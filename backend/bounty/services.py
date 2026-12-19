"""Logique metier : workflow des rapports, points, classement, badges."""
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from accounts.models import User

from . import constants as c
from .models import Comment, Dispute, Report

SYSTEM_MESSAGES = {
    c.STATUS_REVIEW: "Rapport pris en charge : statut « En analyse ».",
    c.STATUS_VALID: "Faille validée (gravité {sev}) : {pts} points crédités.",
    c.STATUS_REFUSED: "Rapport refusé.",
    c.STATUS_DUPLICATE: "Rapport classé en doublon.",
    c.STATUS_FIXED: "Faille marquée comme corrigée.",
}


def can_view_report(user, report):
    """Controle d'acces objet (protection IDOR)."""
    if not user.is_authenticated:
        return False
    return (
        report.author_id == user.id
        or report.program.owner_id == user.id
        or user.is_platform_admin
    )


def can_qualify_report(user, report):
    return user.is_authenticated and (report.program.owner_id == user.id or user.is_platform_admin)


@transaction.atomic
def transition_report(report, to_status, actor, severity=None, note=""):
    """Change le statut d'un rapport. Statut et points changent dans la meme transaction."""
    report = Report.objects.select_for_update().select_related("program").get(pk=report.pk)
    if not can_qualify_report(actor, report):
        raise PermissionDenied("Seule l'organisation du programme peut qualifier ce rapport.")
    allowed = c.TRANSITIONS.get(report.status, set())
    if to_status not in allowed:
        raise ValidationError({
            "status": f"Transition impossible : « {c.STATUS_LABELS[report.status]} » "
                      f"vers « {c.STATUS_LABELS.get(to_status, to_status)} »."
        })

    now = timezone.now()
    if to_status == c.STATUS_VALID:
        if severity not in c.SEVERITY_POINTS:
            raise ValidationError({"severity": "Choisissez la gravité retenue."})
        report.severity_final = severity
        report.points = c.SEVERITY_POINTS[severity]
        report.qualified_at = now
    elif to_status in (c.STATUS_REFUSED, c.STATUS_DUPLICATE):
        report.points = 0
        report.qualified_at = now
    elif to_status == c.STATUS_FIXED:
        report.fixed_at = now

    report.status = to_status
    report.save()

    message = SYSTEM_MESSAGES[to_status].format(
        sev=dict(c.SEVERITY_CHOICES).get(report.severity_final, ""), pts=report.points
    )
    Comment.objects.create(report=report, author=actor, body=message, is_system=True)
    if note.strip():
        Comment.objects.create(report=report, author=actor, body=note.strip())
    return report


@transaction.atomic
def open_dispute(report, student, reason):
    if report.author_id != student.id:
        raise PermissionDenied("Seul l'auteur du rapport peut contester la décision.")
    if report.status not in c.DISPUTABLE_STATUSES:
        raise ValidationError({"detail": "Seules les décisions « Refusé » ou « Doublon » peuvent être contestées."})
    if hasattr(report, "dispute"):
        raise ValidationError({"detail": "Cette décision a déjà été contestée."})
    if len(reason.strip()) < 20:
        raise ValidationError({"reason": "Expliquez votre contestation (20 caractères minimum)."})
    dispute = Dispute.objects.create(report=report, reason=reason.strip(), contested_status=report.status)
    Comment.objects.create(report=report, author=student, is_system=True,
                           body="Décision contestée : l'équipe Huntini va arbitrer.")
    return dispute


@transaction.atomic
def resolve_dispute(dispute, admin, decision, note):
    if dispute.status != Dispute.OPEN:
        raise ValidationError({"detail": "Ce litige est déjà arbitré."})
    if decision not in (Dispute.UPHELD, Dispute.OVERTURNED):
        raise ValidationError({"decision": "Décision inconnue."})
    if not note.strip():
        raise ValidationError({"note": "Motivez la décision : elle est transmise aux deux parties."})
    report = Report.objects.select_for_update().get(pk=dispute.report_id)
    dispute.status = decision
    dispute.resolution_note = note.strip()
    dispute.resolved_by = admin
    dispute.resolved_at = timezone.now()
    dispute.save()
    if decision == Dispute.OVERTURNED:
        report.status = c.STATUS_REVIEW
        report.points = 0
        report.qualified_at = None
        report.save()
        body = f"Arbitrage Huntini : rapport rouvert pour une nouvelle analyse. {note.strip()}"
    else:
        body = f"Arbitrage Huntini : décision maintenue. {note.strip()}"
    Comment.objects.create(report=report, author=admin, body=body, is_system=True)
    return dispute


def leaderboard_queryset():
    rewarded = Q(reports__status__in=c.REWARDED_STATUSES)
    return (
        User.objects.filter(role=User.Role.STUDENT, is_active=True)
        .annotate(
            total_points=Coalesce(Sum("reports__points", filter=rewarded), 0),
            validated_count=Count("reports", filter=rewarded),
        )
        .filter(total_points__gt=0)
        .order_by("-total_points", "-validated_count", "username")
    )


def ranked_leaderboard():
    """Classement avec ex aequo (1, 2, 2, 4...)."""
    rows, last_points, rank = [], None, 0
    for i, u in enumerate(leaderboard_queryset(), start=1):
        if u.total_points != last_points:
            rank, last_points = i, u.total_points
        rows.append({
            "rank": rank, "username": u.username, "initials": u.initials,
            "points": u.total_points, "validated": u.validated_count,
        })
    return rows


def student_summary(user):
    rows = ranked_leaderboard()
    me = next((r for r in rows if r["username"] == user.username), None)
    return {
        "points": me["points"] if me else 0,
        "validated": me["validated"] if me else 0,
        "rank": me["rank"] if me else None,
        "ranked_total": len(rows),
    }


def badges_for(user):
    rewarded = user.reports.filter(status__in=c.REWARDED_STATUSES)
    n = rewarded.count()
    earned = {
        "first": n >= 1,
        "critical": rewarded.filter(severity_final="critical").exists(),
        "five": n >= 5,
        "ten": n >= 10,
        "fixer": user.reports.filter(status=c.STATUS_FIXED).exists(),
    }
    progress = {"five": min(n, 5) / 5, "ten": min(n, 10) / 10}
    return [
        {**b, "earned": earned[b["code"]], "progress": progress.get(b["code"], 1.0 if earned[b["code"]] else 0.0)}
        for b in c.BADGES
    ]
