from django.urls import path

from . import views as v

urlpatterns = [
    # Public
    path("meta/", v.MetaView.as_view()),
    path("stats/", v.PublicStatsView.as_view()),
    path("programs/", v.ProgramListView.as_view()),
    path("programs/<slug:slug>/", v.ProgramDetailView.as_view()),
    path("programs/<slug:slug>/reports/", v.ReportCreateView.as_view()),
    path("programs/<slug:slug>/access/", v.ProgramAccessView.as_view()),
    path("programs/<slug:slug>/file/", v.ProgramAssetView.as_view()),
    path("leaderboard/", v.LeaderboardView.as_view()),
    path("researchers/<str:username>/", v.ResearcherView.as_view()),
    # Etudiant
    path("student/dashboard/", v.StudentDashboardView.as_view()),
    path("student/reports/", v.MyReportsView.as_view()),
    path("student/badges/", v.MyBadgesView.as_view()),
    # Rapports
    path("reports/<int:pk>/", v.ReportDetailView.as_view()),
    path("reports/<int:pk>/comments/", v.ReportCommentView.as_view()),
    path("reports/<int:pk>/transition/", v.ReportTransitionView.as_view()),
    path("reports/<int:pk>/dispute/", v.ReportDisputeView.as_view()),
    path("reports/<int:pk>/reward/", v.ReportRewardView.as_view()),
    path("reports/<int:pk>/attachment/", v.ReportAttachmentView.as_view()),
    # Organisation
    path("org/dashboard/", v.OrgDashboardView.as_view()),
    path("org/programs/", v.OrgProgramListCreateView.as_view()),
    path("org/programs/<int:pk>/", v.OrgProgramDetailView.as_view()),
    path("org/programs/<int:pk>/stats/", v.OrgProgramStatsView.as_view()),
    path("org/programs/<int:pk>/access/", v.OrgProgramAccessView.as_view()),
    path("org/reports/", v.OrgReportsView.as_view()),
    path("programs/<int:pk>/authorization/", v.ProgramAuthorizationView.as_view()),
    # Administration
    path("admin/dashboard/", v.AdminDashboardView.as_view()),
    path("admin/programs/", v.AdminProgramsView.as_view()),
    path("admin/programs/<int:pk>/", v.AdminProgramReviewView.as_view()),
    path("admin/disputes/", v.AdminDisputesView.as_view()),
    path("admin/disputes/<int:pk>/", v.AdminDisputeDetailView.as_view()),
    path("admin/rewards/", v.AdminRewardsView.as_view()),
    path("admin/users/", v.AdminUsersView.as_view()),
    path("admin/users/<int:pk>/", v.AdminUserDetailView.as_view()),
]
