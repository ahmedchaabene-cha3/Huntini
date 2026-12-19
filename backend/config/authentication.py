from rest_framework import authentication

SAFE_METHODS = ("GET", "HEAD", "OPTIONS", "TRACE")


class CsrfSessionAuthentication(authentication.SessionAuthentication):
    """SessionAuthentication de DRF ne verifie le jeton CSRF que pour un utilisateur
    deja connecte. Ici le controle s'applique a toute requete non sure, y compris
    connexion et inscription (protection contre le login CSRF)."""

    def authenticate(self, request):
        if request.method not in SAFE_METHODS:
            self.enforce_csrf(request)
        user = getattr(request._request, "user", None)
        if not user or not user.is_active:
            return None
        return (user, None)
