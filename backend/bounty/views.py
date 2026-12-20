from django.conf import settings
from django.db.models import Avg, Count, F, Prefetch, Q
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import generics, status
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsOrganization, IsPlatformAdmin, IsStudent, IsVerifiedStudent
from accounts.serializers import UserSerializer
from config.pagination import OptionalPagination, paginate

from . import constants as c
from . import services
from .models import AssetAccess, Comment, Dispute, Program, Report, Reward
from .scope import parse_lines
from .serializers import (
    CommentSerializer,
    DisputeSerializer,
    ProgramDetailSerializer,
    ProgramListSerializer,
    ProgramPrivateSerializer,
    ProgramWriteSerializer,
    ReportCreateSerializer,
    ReportDetailSerializer,
    ReportListSerializer,
)

VALIDATED = Q(reports__status__in=c.VALIDATED_STATUSES)


def program_qs():
    return Program.objects.select_related("owner").annotate(
        report_count=Count("reports", distinct=True),
        validated_count=Count("reports", filter=VALIDATED, distinct=True),
    )


def report_qs():
    return Report.objects.select_related("program__owner", "author", "dispute", "reward")


def report_detail_qs():
    return report_qs().prefetch_related(Prefetch("comments", queryset=Comment.objects.select_related("author")))


# ---------- Zone publique ----------

class MetaView(APIView):
    """Referentiels utilises par les formulaires du frontend."""

    def get(self, request):
        return Response({
            "severities": [{"value": v, "label": label, "points": c.SEVERITY_POINTS[v]} for v, label in c.SEVERITY_CHOICES],
            "owasp": [{"value": v, "label": label} for v, label in c.OWASP_CHOICES],
            "statuses": [{"value": v, "label": label} for v, label in c.REPORT_STATUS_CHOICES],
            "kinds": [{"value": v, "label": label} for v, label in c.PROGRAM_KIND_CHOICES],
            "university_domains": list(settings.UNIVERSITY_EMAIL_DOMAINS),
        })


class PublicStatsView(APIView):
    def get(self, request):
        validated = Report.objects.filter(status__in=c.VALIDATED_STATUSES)
        return Response({
            "programs": Program.objects.filter(status=c.PROGRAM_PUBLISHED).count(),
            "researchers": services.leaderboard_queryset().count(),
            "validated": validated.count(),
            "fixed": Report.objects.filter(status=c.STATUS_FIXED).count(),
        })


class ProgramListView(generics.ListAPIView):
    serializer_class = ProgramListSerializer
    pagination_class = OptionalPagination

    def get_queryset(self):
        qs = program_qs().filter(status=c.PROGRAM_PUBLISHED)
        q = self.request.query_params.get("q", "").strip()
        kind = self.request.query_params.get("kind", "").strip()
        if q:
            qs = qs.filter(
                Q(name__icontains=q) | Q(description__icontains=q)
                | Q(owner__display_name__icontains=q) | Q(scope_in__icontains=q)
            )
        if kind:
            qs = qs.filter(kind=kind)
        order = self.request.query_params.get("order", "recent")
        if order == "reports":
            qs = qs.order_by("-report_count", "name", "pk")
        elif order == "name":
            qs = qs.order_by("name", "pk")
        else:
            # Tri explicite : avec l'agregation (Count), Meta.ordering est ignore.
            qs = qs.order_by(F("published_at").desc(nulls_last=True), "-pk")
        return qs


class ProgramDetailView(generics.RetrieveAPIView):
    serializer_class = ProgramDetailSerializer
    lookup_field = "slug"

    def get_object(self):
        program = get_object_or_404(program_qs(), slug=self.kwargs["slug"])
        user = self.request.user
        visible = program.status == c.PROGRAM_PUBLISHED or (
            user.is_authenticated and (program.owner_id == user.id or user.is_platform_admin)
        )
        if not visible:
            raise Http404
        return program


class LeaderboardView(APIView):
    PAGE_SIZE = 20

    def get(self, request):
        rows = services.ranked_leaderboard()
        me = request.user.username if request.user.is_authenticated else None
        # Page ou figure l'utilisateur connecte (lien « Voir ma position »), si classe.
        index = next((i for i, r in enumerate(rows) if r["username"] == me), None)
        my_page = index // self.PAGE_SIZE + 1 if index is not None else None
        return paginate(request, rows, page_size=self.PAGE_SIZE, me=me, my_page=my_page)


class ResearcherView(APIView):
    def get(self, request, username):
        user = get_object_or_404(User, username=username, role=User.Role.STUDENT, is_active=True)
        validated = (
            user.reports.filter(status__in=c.VALIDATED_STATUSES)
            .order_by("-qualified_at")
            .values("owasp", "severity_final", "points", "status", "qualified_at")
        )
        return Response({
            "username": user.username,
            "initials": user.initials,
            "avatar": user.avatar_code,
            "bio": user.bio,
            "website": user.website,
            "github": user.github,
            "linkedin": user.linkedin,
            "real_name": user.public_real_name,
            "university": user.university,
            "field_of_study": user.field_of_study,
            "study_level": user.get_study_level_display(),
            "skills": user.skill_labels,
            "verified": user.email_verified,
            "date_joined": user.date_joined,
            "summary": services.student_summary(user),
            # Le detail technique reste prive : seuls le type et la gravite sont publics.
            "validated": [
                {"type": c.OWASP_SHORT.get(r["owasp"], r["owasp"]), "severity": r["severity_final"],
                 "points": r["points"], "fixed": r["status"] == c.STATUS_FIXED, "date": r["qualified_at"]}
                for r in validated
            ],
            "badges": services.badges_for(user),
        })


# ---------- Espace etudiant ----------

def pending_rewards(**filters):
    """Rapports dont la recompense n'est pas encore confirmee, du plus ancien au plus recent."""
    reports = report_qs().filter(reward__isnull=False, **filters).exclude(reward__status=c.REWARD_RECEIVED)
    return ReportListSerializer(reports.order_by("reward__due_at"), many=True).data


class StudentDashboardView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        reports = report_qs().filter(author=request.user)[:5]
        top = services.ranked_leaderboard()[:5]
        return Response({
            "summary": services.student_summary(request.user),
            "recent": ReportListSerializer(reports, many=True).data,
            "leaderboard": top,
            "rewards": pending_rewards(author=request.user),
            "open_count": request.user.reports.filter(status__in=c.OPEN_STATUSES).count(),
        })


class MyReportsView(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = ReportListSerializer
    pagination_class = OptionalPagination

    def get_queryset(self):
        # Tri explicite pour la pagination : celui de Report.Meta.ordering, departage par pk.
        qs = report_qs().filter(author=self.request.user).order_by("-created_at", "-pk")
        st = self.request.query_params.get("status")
        return qs.filter(status=st) if st else qs


class MyBadgesView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        return Response({"badges": services.badges_for(request.user), "summary": services.student_summary(request.user)})


class ReportCreateView(APIView):
    permission_classes = [IsVerifiedStudent]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, slug):
        program = get_object_or_404(Program, slug=slug, status=c.PROGRAM_PUBLISHED)
        ser = ReportCreateSerializer(data=request.data, context={"request": request, "program": program})
        ser.is_valid(raise_exception=True)
        report = ser.save()
        Comment.objects.create(report=report, author=request.user, is_system=True,
                               body="Rapport envoyé. Vérification automatique : cible dans le périmètre.")
        return Response(ReportDetailSerializer(report, context={"request": request}).data, status=status.HTTP_201_CREATED)


# ---------- Rapports (etudiant, organisation, administration) ----------

class ReportDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_report(self, request, pk):
        report = get_object_or_404(report_detail_qs(), pk=pk)
        if not services.can_view_report(request.user, report):
            raise Http404  # 404 plutot que 403 : on ne confirme pas l'existence du rapport
        return report

    def get(self, request, pk):
        report = self.get_report(request, pk)
        return Response(ReportDetailSerializer(report, context={"request": request}).data)


class ReportCommentView(ReportDetailView):
    def post(self, request, pk):
        report = self.get_report(request, pk)
        body = str(request.data.get("body", "")).strip()
        if not body:
            raise ValidationError({"body": "Le commentaire est vide."})
        if len(body) > 4000:
            raise ValidationError({"body": "4000 caractères maximum."})
        comment = Comment.objects.create(report=report, author=request.user, body=body)
        Report.objects.filter(pk=report.pk).update(updated_at=timezone.now())
        return Response(CommentSerializer(comment).data, status=status.HTTP_201_CREATED)


class ReportTransitionView(ReportDetailView):
    def post(self, request, pk):
        report = self.get_report(request, pk)
        services.transition_report(
            report, request.data.get("status"), request.user,
            severity=request.data.get("severity"), note=str(request.data.get("note", "")),
        )
        report = get_object_or_404(report_detail_qs(), pk=pk)
        return Response(ReportDetailSerializer(report, context={"request": request}).data)


class ReportDisputeView(ReportDetailView):
    def post(self, request, pk):
        report = self.get_report(request, pk)
        services.open_dispute(report, request.user, str(request.data.get("reason", "")))
        report = get_object_or_404(report_detail_qs(), pk=pk)
        return Response(ReportDetailSerializer(report, context={"request": request}).data, status=201)


class ReportRewardView(ReportDetailView):
    def post(self, request, pk):
        report = self.get_report(request, pk)
        services.update_reward(report, request.user, request.data.get("action"), str(request.data.get("note", "")))
        return self.get(request, pk)


class ReportAttachmentView(ReportDetailView):
    def get(self, request, pk):
        report = self.get_report(request, pk)
        if not report.attachment:
            raise Http404
        return FileResponse(report.attachment.open("rb"), as_attachment=True, filename=report.attachment_name)


# ---------- Espace organisation ----------

def avg_delay_days(reports):
    agg = reports.filter(qualified_at__isnull=False).aggregate(d=Avg(F("qualified_at") - F("created_at")))
    delta = agg["d"]
    if delta is None:
        return None
    return round(delta.total_seconds() / 86400, 1)


class OrgDashboardView(APIView):
    permission_classes = [IsOrganization]

    def get(self, request):
        reports = Report.objects.filter(program__owner=request.user)
        queue = report_qs().filter(program__owner=request.user, status__in=c.OPEN_STATUSES).order_by("created_at")[:6]
        programs = program_qs().filter(owner=request.user)
        return Response({
            "stats": {
                "to_process": reports.filter(status__in=c.OPEN_STATUSES).count(),
                "to_fix": reports.filter(status=c.STATUS_VALID).count(),
                "published": programs.filter(status=c.PROGRAM_PUBLISHED).count(),
                "avg_delay_days": avg_delay_days(reports),
            },
            "rewards": pending_rewards(program__owner=request.user),
            "queue": ReportListSerializer(queue, many=True).data,
            "programs": ProgramListSerializer(programs, many=True).data,
        })


def require_access(data, program=None):
    """Embarque ou IA : sans fichier ni acces de test, il n'y aurait rien a tester."""
    def value(name, default=""):
        return data.get(name, getattr(program, name, default))

    if value("kind", "web") in c.NAMED_KINDS and not (value("asset") or value("access_notes")):
        raise ValidationError({"asset": "Déposez un fichier ou décrivez un accès de test."})


def is_submitted(request):
    return str(request.data.get("submit", "")).lower() in ("1", "true")


def require_authorization(data, program=None):
    if not (data.get("authorization") or (program and program.authorization)):
        raise ValidationError({"authorization": "L'autorisation signée est exigée avant l'envoi pour validation."})


REVIEWED_LISTS = ("scope_in", "scope_out", "forbidden", "rules")


def needs_new_review(program, data):
    """Vrai si la modification touche ce que l'equipe Huntini a controle : cible, regles, autorisation ou sas."""
    return (
        data.get("kind", program.kind) != program.kind
        or any(parse_lines(data.get(f, getattr(program, f))) != parse_lines(getattr(program, f)) for f in REVIEWED_LISTS)
        or data.get("access_notes", program.access_notes).splitlines() != program.access_notes.splitlines()
        or "authorization" in data
        or ("asset" in data and bool(data["asset"] or program.asset))
    )


class OrgProgramListCreateView(APIView):
    permission_classes = [IsOrganization]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        programs = program_qs().filter(owner=request.user).order_by("-created_at")
        return Response(ProgramListSerializer(programs, many=True).data)

    def post(self, request):
        ser = ProgramWriteSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        submit = is_submitted(request)
        if submit:
            require_authorization(ser.validated_data)
            require_access(ser.validated_data)
        program = ser.save(owner=request.user, status=c.PROGRAM_PENDING if submit else c.PROGRAM_DRAFT)
        return Response(ProgramPrivateSerializer(program_qs().get(pk=program.pk)).data, status=201)


class OrgProgramDetailView(APIView):
    permission_classes = [IsOrganization]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_program(self, request, pk):
        return get_object_or_404(program_qs(), pk=pk, owner=request.user)

    def get(self, request, pk):
        return Response(ProgramPrivateSerializer(self.get_program(request, pk)).data)

    def patch(self, request, pk):
        program = self.get_program(request, pk)
        ser = ProgramWriteSerializer(program, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        extra = {}
        if is_submitted(request) and program.status in (c.PROGRAM_DRAFT, c.PROGRAM_CHANGES):
            require_authorization(ser.validated_data, program)
            require_access(ser.validated_data, program)
            extra["status"] = c.PROGRAM_PENDING
        elif program.status == c.PROGRAM_PUBLISHED and needs_new_review(program, ser.validated_data):
            require_access(ser.validated_data, program)
            extra["status"] = c.PROGRAM_PENDING  # masque jusqu'au nouveau controle
        ser.save(**extra)
        return Response(ProgramPrivateSerializer(self.get_program(request, pk)).data)


class OrgProgramStatsView(APIView):
    """Extension : statistiques d'un programme."""
    permission_classes = [IsOrganization]

    def get(self, request, pk):
        program = get_object_or_404(Program, pk=pk, owner=request.user)
        reports = program.reports.all()
        by_status = dict(reports.values_list("status").annotate(n=Count("id")))
        by_sev = dict(
            reports.filter(status__in=c.VALIDATED_STATUSES).values_list("severity_final").annotate(n=Count("id"))
        )
        by_owasp = list(reports.values("owasp").annotate(n=Count("id")).order_by("-n")[:5])
        return Response({
            "program": {"id": program.pk, "name": program.name, "slug": program.slug},
            "total": reports.count(),
            "by_status": [{"value": v, "label": label, "count": by_status.get(v, 0)} for v, label in c.REPORT_STATUS_CHOICES],
            "by_severity": [{"value": v, "label": label, "count": by_sev.get(v, 0)} for v, label in c.SEVERITY_CHOICES],
            "by_owasp": [{"value": r["owasp"], "label": c.OWASP_SHORT.get(r["owasp"]), "count": r["n"]} for r in by_owasp],
            "points_awarded": sum(reports.filter(status__in=c.VALIDATED_STATUSES).values_list("points", flat=True)),
            "avg_delay_days": avg_delay_days(reports),
            "researchers": reports.values("author").distinct().count(),
        })


class OrgReportsView(generics.ListAPIView):
    permission_classes = [IsOrganization]
    serializer_class = ReportListSerializer
    pagination_class = OptionalPagination

    def get_queryset(self):
        # Tri explicite pour la pagination : celui de Report.Meta.ordering, departage par pk.
        qs = report_qs().filter(program__owner=self.request.user).order_by("-created_at", "-pk")
        st = self.request.query_params.get("status")
        if st == "open":
            qs = qs.filter(status__in=c.OPEN_STATUSES)
        elif st:
            qs = qs.filter(status=st)
        program = self.request.query_params.get("program")
        if program:
            qs = qs.filter(program__slug=program)
        return qs


class ProgramAuthorizationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        program = get_object_or_404(Program, pk=pk)
        if not (program.owner_id == request.user.id or request.user.is_platform_admin):
            raise Http404
        if not program.authorization:
            raise Http404
        return FileResponse(program.authorization.open("rb"), as_attachment=True,
                            filename=f"autorisation-{program.slug}.pdf")


# ---------- Sas : remise d'un fichier ou d'un acces de test ----------
# Sens unique : l'organisation depose sur Huntini, l'etudiant retire sur Huntini. Aucun des deux ne se
# connecte a l'autre ; seul le rapport revient vers l'organisation.

def granted_access(program, user):
    return AssetAccess.objects.filter(program=program, student=user, revoked=False).first()


class ProgramAccessView(APIView):
    permission_classes = [IsVerifiedStudent]

    def get(self, request, slug):
        program = get_object_or_404(Program, slug=slug, status=c.PROGRAM_PUBLISHED)
        access = AssetAccess.objects.filter(program=program, student=request.user).first()
        if access is None or access.revoked:
            return Response({"granted": False, "revoked": bool(access)})
        return Response({
            "granted": True, "revoked": False, "accepted_at": access.accepted_at, "notes": program.access_notes,
            "file": {"name": program.asset_name, "size": program.asset_size, "sha256": program.asset_sha256}
            if program.asset else None,
        })

    def post(self, request, slug):
        program = get_object_or_404(Program, slug=slug, status=c.PROGRAM_PUBLISHED)
        if not (program.asset or program.access_notes):
            raise Http404
        if request.data.get("accept") is not True:
            raise ValidationError({"accept": "Acceptez l'engagement de confidentialité."})
        AssetAccess.objects.get_or_create(program=program, student=request.user)  # ne retablit pas un acces retire
        return self.get(request, slug)


class ProgramAssetView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, slug):
        program = get_object_or_404(Program, slug=slug)
        user = request.user
        if not program.asset:
            raise Http404
        if not (program.owner_id == user.id or user.is_platform_admin):
            if program.status != c.PROGRAM_PUBLISHED or not (user.is_student and user.email_verified):
                raise Http404
            access = granted_access(program, user)
            if access is None:
                raise PermissionDenied("Acceptez d'abord l'engagement de confidentialité.")
            AssetAccess.objects.filter(pk=access.pk).update(
                downloads=F("downloads") + 1, last_download_at=timezone.now()
            )
        response = FileResponse(program.asset.open("rb"), as_attachment=True, filename=program.asset_name,
                                content_type="application/octet-stream")
        response["Cache-Control"] = "no-store"
        return response


class OrgProgramAccessView(APIView):
    """Registre du sas pour l'organisation ; POST retire ou retablit l'acces d'un etudiant."""
    permission_classes = [IsOrganization]

    def get(self, request, pk):
        program = get_object_or_404(Program, pk=pk, owner=request.user)
        return Response([
            {"username": a.student.username, "initials": a.student.initials, "avatar": a.student.avatar_code,
             "accepted_at": a.accepted_at, "downloads": a.downloads, "last_download_at": a.last_download_at,
             "revoked": a.revoked}
            for a in program.accesses.select_related("student")
        ])

    def post(self, request, pk):
        program = get_object_or_404(Program, pk=pk, owner=request.user)
        access = get_object_or_404(program.accesses, student__username=str(request.data.get("username", "")))
        access.revoked = request.data.get("revoked") is True
        access.save(update_fields=["revoked"])
        return self.get(request, pk)


# ---------- Administration ----------

class AdminDashboardView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        pending = program_qs().filter(status=c.PROGRAM_PENDING).order_by("created_at")
        disputes = Dispute.objects.filter(status=Dispute.OPEN).select_related("report__author", "report__program")
        return Response({
            "stats": {
                "pending_programs": pending.count(),
                "open_disputes": disputes.count() + Reward.objects.filter(status=c.REWARD_DISPUTED).count(),
                "published_programs": Program.objects.filter(status=c.PROGRAM_PUBLISHED).count(),
                "users": User.objects.filter(is_active=True).count(),
                "reports": Report.objects.count(),
            },
            "pending": ProgramListSerializer(pending[:5], many=True).data,
            "disputes": [dispute_row(d) for d in disputes[:5]],
        })


def dispute_row(d):
    return {
        **DisputeSerializer(d).data,
        "report": {"id": d.report.pk, "ref": d.report.ref, "title": d.report.title,
                   "author": d.report.author.username, "program": d.report.program.name},
    }


class AdminProgramsView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = ProgramListSerializer
    pagination_class = None

    def get_queryset(self):
        st = self.request.query_params.get("status", c.PROGRAM_PENDING)
        qs = program_qs()
        return qs if st == "all" else qs.filter(status=st)


class ProgramChanged(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "Le programme a changé depuis son ouverture. Relisez-le avant de décider."


class AdminProgramReviewView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request, pk):
        program = get_object_or_404(program_qs(), pk=pk)
        return Response({**ProgramPrivateSerializer(program).data, "contact_person": program.owner.contact_person})

    def post(self, request, pk):
        program = get_object_or_404(Program, pk=pk)
        decision = request.data.get("decision")
        note = str(request.data.get("note", "")).strip()
        if program.status != c.PROGRAM_PENDING:
            raise ValidationError({"detail": "Ce programme n'est pas en attente de validation."})
        seen = request.data.get("updated_at")  # version que l'administrateur a sous les yeux
        if seen and parse_datetime(str(seen)) != program.updated_at:
            raise ProgramChanged()
        if decision == "publish":
            checks = request.data.get("checks") or {}
            if not all(checks.get(k) for k in ("authorization", "scope", "rules")):
                raise ValidationError({"checks": "Cochez les trois contrôles avant de publier."})
            program.status = c.PROGRAM_PUBLISHED
            program.published_at = program.published_at or timezone.now()  # date de premiere publication
            program.review_note = ""
        elif decision == "changes":
            if not note:
                raise ValidationError({"note": "Précisez la correction attendue."})
            program.status = c.PROGRAM_CHANGES
            program.review_note = note
        else:
            raise ValidationError({"decision": "Décision inconnue."})
        program.save()
        return Response(ProgramDetailSerializer(program_qs().get(pk=pk)).data)


class AdminDisputesView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        st = request.query_params.get("status", Dispute.OPEN)
        qs = Dispute.objects.select_related("report__author", "report__program")
        if st != "all":
            qs = qs.filter(status=st)
        return Response([dispute_row(d) for d in qs])


class AdminRewardsView(APIView):
    """Recompenses contestees par les etudiants, a arbitrer."""
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        return Response(pending_rewards(reward__status=c.REWARD_DISPUTED))


class AdminDisputeDetailView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request, pk):
        dispute = get_object_or_404(Dispute.objects.select_related("report"), pk=pk)
        report = get_object_or_404(report_detail_qs(), pk=dispute.report_id)
        return Response({
            "dispute": DisputeSerializer(dispute).data,
            "report": ReportDetailSerializer(report, context={"request": request}).data,
        })

    def post(self, request, pk):
        dispute = get_object_or_404(Dispute, pk=pk)
        services.resolve_dispute(dispute, request.user, request.data.get("decision"), str(request.data.get("note", "")))
        return self.get(request, pk)


class AdminUsersView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        qs = User.objects.all().order_by("role", "username")
        role = request.query_params.get("role")
        q = request.query_params.get("q", "").strip()
        if role:
            qs = qs.filter(role=role)
        if q:
            qs = qs.filter(Q(username__icontains=q) | Q(email__icontains=q) | Q(display_name__icontains=q))
        if "page" not in request.query_params:
            qs = qs[:200]  # sans pagination : liste plafonnee
        return paginate(request, qs, serialize=user_rows, page_size=20)


def user_rows(users):
    """Utilisateurs serialises + etat du compte (une seule requete, liste materialisee)."""
    users = list(users)
    data = UserSerializer(users, many=True).data
    for row, u in zip(data, users):
        row["is_active"] = u.is_active
    return data


class AdminUserDetailView(APIView):
    permission_classes = [IsPlatformAdmin]

    def patch(self, request, pk):
        user = get_object_or_404(User, pk=pk)
        if user.pk == request.user.pk:
            raise PermissionDenied("Vous ne pouvez pas modifier votre propre compte ici.")
        if "is_active" in request.data:
            user.is_active = bool(request.data["is_active"])
        if "email_verified" in request.data:
            user.email_verified = bool(request.data["email_verified"])
        user.save()
        data = UserSerializer(user).data
        data["is_active"] = user.is_active
        return Response(data)
