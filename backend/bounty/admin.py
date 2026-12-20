from django.contrib import admin

from .models import Comment, Dispute, Program, Report, Reward


@admin.register(Program)
class ProgramAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "kind", "status", "published_at")
    list_filter = ("status", "kind")
    search_fields = ("name", "scope_in", "owner__display_name")
    prepopulated_fields = {"slug": ("name",)}


class CommentInline(admin.TabularInline):
    model = Comment
    extra = 0


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("ref", "title", "program", "author", "status", "severity_final", "points", "created_at")
    list_filter = ("status", "severity_final", "program")
    search_fields = ("title", "author__username")
    inlines = [CommentInline]


@admin.register(Dispute)
class DisputeAdmin(admin.ModelAdmin):
    list_display = ("report", "contested_status", "status", "created_at")
    list_filter = ("status",)


@admin.register(Reward)
class RewardAdmin(admin.ModelAdmin):
    list_display = ("report", "type", "amount", "status", "due_at", "paid_at", "received_at")
    list_filter = ("status", "type")
