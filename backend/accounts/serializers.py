import re
from urllib.parse import urlsplit

from django.conf import settings
from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import User

USERNAME_RE = re.compile(r"^[a-z0-9_]{3,30}$")


STUDENT_FIELDS = {
    "first_name", "last_name", "show_real_name", "university", "field_of_study", "study_level", "skills", "github",
}
ORGANIZATION_FIELDS = {"org_type", "city", "contact_person", "contact_email"}


def password_errors(password, user):
    """Regles AUTH_PASSWORD_VALIDATORS non respectees ; liste vide si le mot de passe convient."""
    try:
        password_validation.validate_password(password, user)
    except DjangoValidationError as exc:
        return list(exc.messages)
    return []


def check_link(value, domain=None):
    """Lien http(s) uniquement ; si domain est donne, le lien doit pointer vers ce site."""
    if not value:
        return value
    parts = urlsplit(value)
    if parts.scheme not in ("http", "https"):
        raise serializers.ValidationError("Adresse web complète attendue (https://…).")
    host = (parts.hostname or "").lower()
    if domain and host != domain and not host.endswith("." + domain):
        raise serializers.ValidationError(f"Le lien doit pointer vers {domain}.")
    return value


class UserSerializer(serializers.ModelSerializer):
    skills = serializers.ListField(child=serializers.ChoiceField(choices=User.Skill.choices), required=False)
    initials = serializers.CharField(read_only=True)
    public_name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "role", "display_name", "public_name",
            "initials", "bio", "website", "linkedin", "email_verified", "date_joined",
            "first_name", "last_name", "show_real_name", "university", "field_of_study", "study_level",
            "skills", "github", "org_type", "city", "contact_person", "contact_email", "avatar",
        ]
        read_only_fields = ["id", "username", "email", "role", "email_verified", "date_joined"]

    def to_representation(self, user):
        return {**super().to_representation(user), "avatar": user.avatar_code}

    def validate_avatar(self, value):
        if value and value not in self.instance.avatar_choices:
            raise serializers.ValidationError("Avatar inconnu.")
        return value

    def validate_skills(self, value):
        return list(dict.fromkeys(value))  # sans doublon, dans l'ordre choisi

    def validate_website(self, value):
        return check_link(value)

    def validate_github(self, value):
        return check_link(value, "github.com")

    def validate_linkedin(self, value):
        return check_link(value, "linkedin.com")

    def validate_display_name(self, value):
        if self.instance and self.instance.is_organization and not value:
            raise serializers.ValidationError("Indiquez le nom de l'organisation.")
        return value

    def validate(self, attrs):
        # Chaque role ne modifie que ses propres champs ; les autres sont ignores.
        ignored = set()
        if not self.instance.is_student:
            ignored |= STUDENT_FIELDS
        if not self.instance.is_organization:
            ignored |= ORGANIZATION_FIELDS
        return {k: v for k, v in attrs.items() if k not in ignored}


class RegisterSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=[User.Role.STUDENT, User.Role.ORGANIZATION])
    username = serializers.CharField(max_length=30)
    display_name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    accept_rules = serializers.BooleanField()

    def validate_username(self, value):
        value = value.strip().lower()
        if not USERNAME_RE.match(value):
            raise serializers.ValidationError("3 à 30 caractères : lettres minuscules, chiffres et _.")
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Ce pseudo est déjà pris.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Un compte existe déjà avec cette adresse.")
        return value

    def validate_accept_rules(self, value):
        if not value:
            raise serializers.ValidationError("Vous devez accepter les règles d'engagement.")
        return value

    def validate(self, attrs):
        if attrs["role"] == User.Role.STUDENT:
            domain = attrs["email"].rsplit("@", 1)[-1]
            allowed = settings.UNIVERSITY_EMAIL_DOMAINS
            if not any(domain == d or domain.endswith("." + d) for d in allowed):
                raise serializers.ValidationError(
                    {"email": f"Utilisez une adresse universitaire ({', '.join('@' + d for d in allowed)})."}
                )
        if attrs["role"] == User.Role.ORGANIZATION and not attrs.get("display_name", "").strip():
            raise serializers.ValidationError({"display_name": "Indiquez le nom de l'organisation."})
        candidate = User(username=attrs["username"], email=attrs["email"])
        errors = password_errors(attrs["password"], candidate)
        if errors:
            raise serializers.ValidationError({"password": errors})
        return attrs

    def create(self, data):
        return User.objects.create_user(
            username=data["username"],
            email=data["email"],
            password=data["password"],
            role=data["role"],
            display_name=data.get("display_name", "").strip(),
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(trim_whitespace=False)


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(trim_whitespace=False)
    new_password = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError({"current_password": "Mot de passe actuel incorrect."})
        errors = password_errors(attrs["new_password"], user)
        if errors:
            raise serializers.ValidationError({"new_password": errors})
        return attrs


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(trim_whitespace=False)
