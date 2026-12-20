"""Logique metier : workflow des rapports, points, classement, badges."""
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from accounts.models import User

from . import constants as c
from .models import Comment, Dispute, Report, Reward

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
    if to_status == c.STATUS_VALID:
        reward = create_reward(report)
        if reward:
            Comment.objects.create(report=report, author=actor, is_system=True,
                                   body=f"Récompense à verser : {reward.label}.")
    if note.strip():
        Comment.objects.create(report=report, author=actor, body=note.strip())
    return report


def create_reward(report):
    """Recompense due selon l'offre en vigueur a l'envoi du rapport ; None s'il n'y en a pas."""
    offer = report.reward_offer or {}
    kind = offer.get("type", c.REWARD_NONE)
    amount = offer.get("amounts", {}).get(report.severity_final, 0) if kind == c.REWARD_MONEY else 0
    if kind == c.REWARD_NONE or (kind == c.REWARD_MONEY and not amount):
        return None
    return Reward.objects.create(report=report, type=kind, amount=amount, details=offer.get("details", ""))


# action -> (role, statuts de depart, statut d'arrivee)
REWARD_ACTIONS = {
    "pay": ("owner", {c.REWARD_DUE}, c.REWARD_PAID),
    "confirm": ("author", {c.REWARD_PAID}, c.REWARD_RECEIVED),
    "dispute": ("author", {c.REWARD_DUE, c.REWARD_PAID}, c.REWARD_DISPUTED),
    "owed": ("admin", {c.REWARD_DISPUTED}, c.REWARD_DUE),
    "settled": ("admin", {c.REWARD_DISPUTED}, c.REWARD_RECEIVED),
}


def _has_reward_role(user, report, role):
    return {
        "owner": report.program.owner_id == user.id,
        "author": report.author_id == user.id,
        "admin": user.is_platform_admin,
    }[role]


def _too_early(reward, action):
    return action == "dispute" and reward.status == c.REWARD_DUE and timezone.now() < reward.disputable_at


def reward_actions(user, report):
    """Actions possibles maintenant pour cet utilisateur sur la recompense du rapport."""
    reward = getattr(report, "reward", None)
    if reward is None:
        return []
    return [
        name for name, (role, sources, _) in REWARD_ACTIONS.items()
        if reward.status in sources and _has_reward_role(user, report, role) and not _too_early(reward, name)
    ]


@transaction.atomic
def update_reward(report, actor, action, note=""):
    if action not in REWARD_ACTIONS:
        raise ValidationError({"action": "Action inconnue."})
    role, sources, target = REWARD_ACTIONS[action]
    if not _has_reward_role(actor, report, role):
        raise PermissionDenied("Cette action est réservée à une autre partie.")
    reward = Reward.objects.select_for_update().filter(report=report).first()
    if reward is None or reward.status not in sources:
        raise ValidationError({"detail": "Action impossible dans l'état actuel de la récompense."})
    if _too_early(reward, action):
        raise ValidationError({
            "detail": f"L'organisation a {c.REWARD_DELAY_DAYS} jours pour verser la récompense avant un signalement."
        })
    note = note.strip()
    if action == "dispute" and len(note) < 20:
        raise ValidationError({"note": "Expliquez le problème (20 caractères minimum)."})
    if role == "admin" and not note:
        raise ValidationError({"note": "Motivez la décision : elle est transmise aux deux parties."})
    if len(note) > 2000:
        raise ValidationError({"note": "2000 caractères maximum."})

    now = timezone.now()
    reward.status = target
    if action == "pay":
        reward.paid_at = now
        body = f"Récompense déclarée versée : {reward.label}."
    elif action == "confirm":
        reward.received_at = now
        body = "Récompense reçue : l'étudiant confirme."
    elif action == "dispute":
        reward.dispute_reason, reward.resolution_note = note, ""
        body = "Récompense contestée : l'équipe Huntini va arbitrer."
    elif action == "owed":
        reward.resolution_note, reward.due_at, reward.paid_at = note, now, None
        body = f"Arbitrage Huntini : la récompense reste à verser. {note}"
    else:
        reward.resolution_note, reward.received_at = note, now
        body = f"Arbitrage Huntini : récompense considérée comme reçue. {note}"
    reward.save()
    Comment.objects.create(report=report, author=actor, body=body, is_system=True)
    return reward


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
    validated = Q(reports__status__in=c.VALIDATED_STATUSES)
    return (
        User.objects.filter(role=User.Role.STUDENT, is_active=True)
        .annotate(
            total_points=Coalesce(Sum("reports__points", filter=validated), 0),
            validated_count=Count("reports", filter=validated),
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
            "rank": rank, "username": u.username, "initials": u.initials, "avatar": u.avatar_code,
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
    validated = user.reports.filter(status__in=c.VALIDATED_STATUSES)
    n = validated.count()
    earned = {
        "first": n >= 1,
        "critical": validated.filter(severity_final="critical").exists(),
        "five": n >= 5,
        "ten": n >= 10,
        "fixer": user.reports.filter(status=c.STATUS_FIXED).exists(),
    }
    progress = {"five": min(n, 5) / 5, "ten": min(n, 10) / 10}
    return [
        {**b, "earned": earned[b["code"]], "progress": progress.get(b["code"], 1.0 if earned[b["code"]] else 0.0)}
        for b in c.BADGES
    ]
