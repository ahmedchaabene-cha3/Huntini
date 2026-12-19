import re

from django.conf import settings
from django.contrib.auth import password_validation
from rest_framework import serializers

from .models import User

USERNAME_RE = re.compile(r"^[a-z0-9_]{3,30}$")


class UserSerializer(serializers.ModelSerializer):
    initials = serializers.CharField(read_only=True)
    public_name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "role", "display_name", "public_name",
            "initials", "bio", "website", "email_verified", "date_joined",
        ]
        read_only_fields = ["id", "username", "email", "role", "email_verified", "date_joined"]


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
        try:
            password_validation.validate_password(attrs["password"], candidate)
        except Exception as exc:  # ValidationError de Django
            raise serializers.ValidationError({"password": list(exc.messages)})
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
        try:
            password_validation.validate_password(attrs["new_password"], user)
        except Exception as exc:
            raise serializers.ValidationError({"new_password": list(exc.messages)})
        return attrs


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(trim_whitespace=False)
