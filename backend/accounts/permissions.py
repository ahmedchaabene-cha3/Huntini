from rest_framework.permissions import BasePermission


class IsStudent(BasePermission):
    message = "Réservé aux comptes étudiants."

    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_student)


class IsVerifiedStudent(BasePermission):
    message = "Vérifiez votre adresse universitaire avant de soumettre un rapport."

    def has_permission(self, request, view):
        u = request.user
        return bool(u.is_authenticated and u.is_student and u.email_verified)


class IsOrganization(BasePermission):
    message = "Réservé aux organisations."

    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_organization)


class IsPlatformAdmin(BasePermission):
    message = "Réservé à l'équipe Huntini."

    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_platform_admin)
