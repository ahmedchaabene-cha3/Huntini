from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class HuntiniUserAdmin(UserAdmin):
    list_display = ("username", "email", "role", "display_name", "email_verified", "is_active")
    list_filter = ("role", "email_verified", "is_active")
    fieldsets = UserAdmin.fieldsets + (
        ("Huntini", {"fields": ("role", "display_name", "bio", "website", "email_verified")}),
    )
