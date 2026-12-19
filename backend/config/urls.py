from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Huntini : back-office"
admin.site.site_title = "Huntini"

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/contact/", include("contact.urls")),
    path("api/", include("bounty.urls")),
]
