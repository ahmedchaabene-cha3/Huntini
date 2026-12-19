import logging

from django.conf import settings
from django.contrib.auth import authenticate, login, logout, password_validation, update_session_auth_hash
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.mail import send_mail
from django.utils.decorators import method_decorator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import (
    LoginSerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    RegisterSerializer,
    UserSerializer,
)

log = logging.getLogger(__name__)
VERIFY_SALT = "huntini.email-verification"
VERIFY_MAX_AGE = 60 * 60 * 48  # 48 h


def make_verification_token(user):
    return signing.dumps({"uid": user.pk, "email": user.email}, salt=VERIFY_SALT)


def send_verification_email(user):
    token = make_verification_token(user)
    link = f"{settings.FRONTEND_URL}/inscription/verification?token={token}"
    send_mail(
        "Huntini : confirmez votre adresse",
        f"Bonjour {user.public_name},\n\nConfirmez votre adresse en ouvrant ce lien (valable 48 h) :\n{link}\n",
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
    )
    return link


@method_decorator(ensure_csrf_cookie, name="get")
class CsrfView(APIView):
    """Pose le cookie csrftoken ; le frontend le renvoie dans l'en-tete X-CSRFToken."""

    def get(self, request):
        return Response({"detail": "ok"})


class MeView(APIView):
    def get(self, request):
        if not request.user.is_authenticated:
            return Response({"user": None})
        return Response({"user": UserSerializer(request.user).data})

    def patch(self, request):
        if not request.user.is_authenticated:
            return Response({"detail": "Connexion requise.", "errors": {}}, status=401)
        ser = UserSerializer(request.user, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response({"user": ser.data})


class RegisterView(APIView):
    throttle_scope = "register"

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        send_verification_email(user)
        login(request, user)
        return Response({"user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    throttle_scope = "login"

    def post(self, request):
        ser = LoginSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"].strip().lower()
        account = User.objects.filter(email__iexact=email).first()
        user = None
        if account is not None:
            user = authenticate(request, username=account.username, password=ser.validated_data["password"])
        if user is None:
            # Message identique dans tous les cas : pas d'enumeration de comptes.
            return Response({"detail": "Email ou mot de passe incorrect.", "errors": {}}, status=400)
        login(request, user)
        return Response({"user": UserSerializer(user).data})


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class VerifyEmailView(APIView):
    def post(self, request):
        token = request.data.get("token", "")
        try:
            data = signing.loads(token, salt=VERIFY_SALT, max_age=VERIFY_MAX_AGE)
        except signing.SignatureExpired:
            return Response({"detail": "Ce lien a expiré. Demandez-en un nouveau.", "errors": {}}, status=400)
        except signing.BadSignature:
            return Response({"detail": "Lien de vérification invalide.", "errors": {}}, status=400)
        user = User.objects.filter(pk=data.get("uid"), email=data.get("email")).first()
        if user is None:
            return Response({"detail": "Lien de vérification invalide.", "errors": {}}, status=400)
        if not user.email_verified:
            user.email_verified = True
            user.save(update_fields=["email_verified"])
        return Response({"detail": "Adresse vérifiée.", "user": UserSerializer(user).data})


class ResendVerificationView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "register"

    def post(self, request):
        if request.user.email_verified:
            return Response({"detail": "Adresse déjà vérifiée."})
        link = send_verification_email(request.user)
        payload = {"detail": "Un nouveau lien a été envoyé."}
        if settings.DEBUG:
            # Facilite la demonstration sans serveur mail.
            payload["dev_link"] = link
        return Response(payload)


class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = PasswordChangeSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        request.user.set_password(ser.validated_data["new_password"])
        request.user.save()
        update_session_auth_hash(request, request.user)
        return Response({"detail": "Mot de passe modifié."})


class PasswordResetRequestView(APIView):
    throttle_scope = "password_reset"

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f"{settings.FRONTEND_URL}/mot-de-passe-oublie?uid={uid}&token={token}"
            send_mail(
                "Huntini : réinitialisation du mot de passe",
                f"Pour choisir un nouveau mot de passe, ouvrez ce lien :\n{link}\n",
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
            )
        # Reponse identique que le compte existe ou non.
        return Response({"detail": "Si un compte existe avec cette adresse, un lien vient d'être envoyé."})


class PasswordResetConfirmView(APIView):
    throttle_scope = "password_reset"

    def post(self, request):
        ser = PasswordResetConfirmSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            pk = force_str(urlsafe_base64_decode(ser.validated_data["uid"]))
            user = User.objects.get(pk=pk)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            user = None
        if user is None or not default_token_generator.check_token(user, ser.validated_data["token"]):
            return Response({"detail": "Lien invalide ou expiré.", "errors": {}}, status=400)
        try:
            password_validation.validate_password(ser.validated_data["new_password"], user)
        except Exception as exc:
            return Response({"detail": "Mot de passe trop faible.", "errors": {"new_password": list(exc.messages)}}, status=400)
        user.set_password(ser.validated_data["new_password"])
        user.save()
        return Response({"detail": "Mot de passe modifié. Vous pouvez vous connecter."})
