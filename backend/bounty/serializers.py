import hashlib
from pathlib import Path

from django.db import transaction
from rest_framework import serializers

from . import constants as c
from .models import Comment, Dispute, Program, Report, Reward
from .scope import IN_SCOPE, NOT_LISTED, OUT_OF_SCOPE, check_scope, parse_lines
from .services import can_qualify_report, reward_actions
from .validators import validate_asset, validate_scope_lines, validate_target_names, validate_upload


def user_payload(user):
    return {"username": user.username, "name": user.public_name, "initials": user.initials,
            "avatar": user.avatar_code}


def org_detail_payload(user):
    """Encadre « A propos de l'organisation ». Ni email de connexion, ni personne a contacter."""
    return {
        **user_payload(user),
        "bio": user.bio,
        "type": user.get_org_type_display(),
        "city": user.city,
        "website": user.website,
        "linkedin": user.linkedin,
        "contact_email": user.contact_email,
    }


# ---------- Programmes ----------

class ProgramListSerializer(serializers.ModelSerializer):
    org = serializers.SerializerMethodField()
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    primary_domain = serializers.CharField(read_only=True)
    report_count = serializers.IntegerField(read_only=True, default=0)
    reward = serializers.JSONField(source="reward_offer", read_only=True)

    class Meta:
        model = Program
        fields = [
            "id", "slug", "name", "kind", "kind_label", "description", "org", "primary_domain",
            "report_count", "status", "status_label", "published_at", "created_at", "reward",
        ]

    def get_org(self, obj):
        return user_payload(obj.owner)


class ProgramDetailSerializer(ProgramListSerializer):
    scope_in = serializers.SerializerMethodField()
    scope_out = serializers.SerializerMethodField()
    forbidden = serializers.SerializerMethodField()
    rules = serializers.SerializerMethodField()
    validated_count = serializers.IntegerField(read_only=True, default=0)
    has_authorization = serializers.SerializerMethodField()
    access = serializers.SerializerMethodField()

    class Meta(ProgramListSerializer.Meta):
        fields = ProgramListSerializer.Meta.fields + [
            "scope_in", "scope_out", "forbidden", "rules", "validated_count",
            "review_note", "has_authorization", "access",
        ]

    def get_org(self, obj):
        return org_detail_payload(obj.owner)

    def get_scope_in(self, obj):
        return obj.scope_in_list

    def get_scope_out(self, obj):
        return obj.scope_out_list

    def get_forbidden(self, obj):
        return [line.strip() for line in obj.forbidden.splitlines() if line.strip()]

    def get_rules(self, obj):
        return [line.strip() for line in obj.rules.splitlines() if line.strip()]

    def get_has_authorization(self, obj):
        return bool(obj.authorization)

    def get_access(self, obj):
        """Ce que contient le sas, sans rien en reveler : ni nom de fichier, ni notes d'acces."""
        return {"file_size": obj.asset_size if obj.asset else None, "has_notes": bool(obj.access_notes)}


class ProgramPrivateSerializer(ProgramDetailSerializer):
    """Pour l'organisation proprietaire et l'equipe Huntini : contenu du sas compris."""

    class Meta(ProgramDetailSerializer.Meta):
        fields = ProgramDetailSerializer.Meta.fields + [
            "access_notes", "asset_name", "asset_size", "asset_sha256", "updated_at",
        ]


class ProgramWriteSerializer(serializers.ModelSerializer):
    authorization = serializers.FileField(required=False)  # remplacable, jamais effacable
    asset = serializers.FileField(required=False, allow_null=True)
    remove_asset = serializers.BooleanField(required=False, write_only=True)

    class Meta:
        model = Program
        fields = ["name", "kind", "description", "scope_in", "scope_out", "forbidden", "rules", "authorization",
                  "asset", "remove_asset", "access_notes",
                  "reward_type", "reward_details", "reward_critical", "reward_high", "reward_medium", "reward_low"]
        extra_kwargs = {f"reward_{s}": {"min_value": 0, "max_value": c.REWARD_MAX} for s in c.SEVERITY_POINTS}

    def validate_authorization(self, f):
        return validate_upload(f, allowed=(".pdf",))

    def validate(self, attrs):
        scope_in = parse_lines(attrs.get("scope_in", getattr(self.instance, "scope_in", "")))
        scope_out = parse_lines(attrs.get("scope_out", getattr(self.instance, "scope_out", "")))
        if not scope_in:
            raise serializers.ValidationError({"scope_in": "Indiquez au moins une cible testable."})
        kind = attrs.get("kind", getattr(self.instance, "kind", "web"))
        check_lines = validate_target_names if kind in c.NAMED_KINDS else validate_scope_lines
        check_lines(scope_in, "scope_in")
        check_lines(scope_out, "scope_out")
        both = set(scope_in) & set(scope_out)
        if both:
            raise serializers.ValidationError({"scope_out": f"{sorted(both)[0]} est à la fois autorisé et exclu."})
        attrs["scope_in"] = "\n".join(scope_in)
        attrs["scope_out"] = "\n".join(scope_out)
        self.clean_reward(attrs)
        self.clean_asset(attrs)
        return attrs

    def validate_asset(self, f):
        return validate_asset(f) if f else f

    def clean_asset(self, attrs):
        f = attrs.get("asset")
        if f:
            digest = hashlib.sha256()
            for chunk in f.chunks():
                digest.update(chunk)
            f.seek(0)
            attrs.update(asset_name=Path(f.name).name[:200], asset_size=f.size, asset_sha256=digest.hexdigest())
        elif attrs.get("remove_asset"):
            attrs.update(asset="", asset_name="", asset_size=0, asset_sha256="")
        else:
            attrs.pop("asset", None)
        attrs.pop("remove_asset", None)

    def update(self, instance, validated_data):
        old = instance.asset.name if "asset" in validated_data else ""
        storage = instance.asset.storage
        program = super().update(instance, validated_data)
        if old and old != program.asset.name:
            transaction.on_commit(lambda: storage.delete(old))  # un fichier retire n'est pas conserve
        return program

    def clean_reward(self, attrs):
        def value(name, default):
            return attrs.get(name, getattr(self.instance, name, default))

        kind = value("reward_type", c.REWARD_NONE)
        fields = [f"reward_{s}" for s in c.SEVERITY_POINTS]  # de la plus grave a la moins grave
        if kind == c.REWARD_MONEY:
            amounts = [value(f, 0) for f in fields]
            if not any(amounts):
                raise serializers.ValidationError({"reward_critical": "Indiquez au moins un montant en dinars."})
            for f, amount in zip(fields, amounts, strict=True):
                if 0 < amount < c.REWARD_MIN:
                    raise serializers.ValidationError({f: f"{c.REWARD_MIN} DT minimum, ou 0 pour des points seulement."})
            for i in range(len(fields) - 1):
                if amounts[i] < amounts[i + 1]:
                    raise serializers.ValidationError(
                        {fields[i]: "Une faille plus grave ne peut pas être moins récompensée."}
                    )
        else:
            attrs.update(dict.fromkeys(fields, 0))
        if kind == c.REWARD_GIFT and not value("reward_details", ""):
            raise serializers.ValidationError({"reward_details": "Décrivez le cadeau."})
        if kind == c.REWARD_NONE:
            attrs["reward_details"] = ""


# ---------- Rapports ----------

class CommentSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ["id", "author", "body", "is_system", "created_at"]

    def get_author(self, obj):
        if obj.author is None:
            return {"username": "huntini", "name": "Huntini", "initials": "HU", "role": "admin"}
        return {**user_payload(obj.author), "role": obj.author.role}


class DisputeSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Dispute
        fields = ["id", "reason", "contested_status", "status", "status_label", "resolution_note", "created_at", "resolved_at"]


class RewardSerializer(serializers.ModelSerializer):
    label = serializers.CharField(read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    disputable_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = Reward
        fields = ["type", "amount", "details", "label", "status", "status_label", "dispute_reason",
                  "resolution_note", "due_at", "paid_at", "received_at", "disputable_at"]


class ReportListSerializer(serializers.ModelSerializer):
    ref = serializers.CharField(read_only=True)
    program = serializers.SerializerMethodField()
    author = serializers.CharField(source="author.username", read_only=True)
    potential_points = serializers.IntegerField(read_only=True)
    has_dispute = serializers.SerializerMethodField()
    reward = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            "id", "ref", "title", "program", "author", "severity_estimated", "severity_final",
            "status", "points", "potential_points", "created_at", "updated_at", "has_dispute", "reward",
        ]

    def get_program(self, obj):
        return {"slug": obj.program.slug, "name": obj.program.name, "org": obj.program.owner.public_name}

    def get_has_dispute(self, obj):
        return hasattr(obj, "dispute")

    def get_reward(self, obj):
        return RewardSerializer(obj.reward).data if hasattr(obj, "reward") else None


class ReportDetailSerializer(ReportListSerializer):
    owasp_label = serializers.CharField(source="get_owasp_display", read_only=True)
    attachment = serializers.SerializerMethodField()
    scope = serializers.SerializerMethodField()
    comments = CommentSerializer(many=True, read_only=True)
    dispute = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()
    author_info = serializers.SerializerMethodField()

    class Meta(ReportListSerializer.Meta):
        fields = ReportListSerializer.Meta.fields + [
            "target_url", "owasp", "owasp_label", "steps", "impact", "attachment", "scope",
            "comments", "dispute", "permissions", "author_info", "qualified_at", "fixed_at", "reward_offer",
        ]

    def get_attachment(self, obj):
        if not obj.attachment:
            return None
        return {"name": obj.attachment_name, "size": obj.attachment_size, "url": f"/api/reports/{obj.pk}/attachment/"}

    def get_scope(self, obj):
        verdict, host = check_scope(obj.target_url, obj.program.scope_in_list, obj.program.scope_out_list,
                                    named=obj.program.has_named_targets)
        return {"verdict": verdict, "host": host}

    def get_dispute(self, obj):
        return DisputeSerializer(obj.dispute).data if hasattr(obj, "dispute") else None

    def get_author_info(self, obj):
        return user_payload(obj.author)

    def get_permissions(self, obj):
        user = self.context["request"].user
        qualify = can_qualify_report(user, obj)
        return {
            "can_qualify": qualify,
            "transitions": sorted(c.TRANSITIONS[obj.status]) if qualify else [],
            "can_dispute": obj.author_id == user.id and obj.status in c.DISPUTABLE_STATUSES and not hasattr(obj, "dispute"),
            "reward_actions": reward_actions(user, obj),
        }


class ReportCreateSerializer(serializers.ModelSerializer):
    attachment = serializers.FileField(required=False, allow_null=True)
    accept_rules = serializers.BooleanField(write_only=True)

    class Meta:
        model = Report
        fields = ["title", "target_url", "owasp", "severity_estimated", "steps", "impact", "attachment", "accept_rules"]

    def validate_title(self, v):
        v = v.strip()
        if len(v) < 8:
            raise serializers.ValidationError("Résumez la faille en une phrase (8 caractères minimum).")
        return v

    def validate_steps(self, v):
        if len(v.strip()) < 30:
            raise serializers.ValidationError("Détaillez les étapes de reproduction (30 caractères minimum).")
        return v.strip()

    def validate_attachment(self, f):
        return validate_upload(f) if f else f

    def validate_accept_rules(self, v):
        if not v:
            raise serializers.ValidationError("Confirmez avoir respecté le périmètre et les règles.")
        return v

    def validate(self, attrs):
        program = self.context["program"]
        verdict, host = check_scope(attrs["target_url"], program.scope_in_list, program.scope_out_list,
                                    named=program.has_named_targets)
        if not attrs["owasp"].startswith(c.OWASP_PREFIX.get(program.kind, "A")):
            raise serializers.ValidationError({"owasp": "Ce type de faille ne correspond pas au type de cible."})
        messages = {
            OUT_OF_SCOPE: f"{host} est explicitement hors périmètre : ce rapport ne peut pas être envoyé.",
            NOT_LISTED: f"{host} ne figure pas dans le périmètre du programme.",
        }
        if verdict != IN_SCOPE:
            raise serializers.ValidationError({"target_url": messages.get(verdict, "URL invalide.")})
        attrs.pop("accept_rules")
        return attrs

    def create(self, data):
        f = data.get("attachment")
        if f:
            data["attachment_name"] = Path(f.name).name[:200]
            data["attachment_size"] = f.size
        program = self.context["program"]
        return Report.objects.create(
            program=program, author=self.context["request"].user, reward_offer=program.reward_offer, **data
        )
