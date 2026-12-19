from django.db import models


class ContactMessage(models.Model):
    SUBJECTS = [
        ("program", "Proposer un programme"),
        ("report", "Question sur un rapport"),
        ("security", "Signaler une faille de Huntini"),
        ("other", "Autre demande"),
    ]
    name = models.CharField(max_length=120)
    email = models.EmailField()
    subject = models.CharField(max_length=20, choices=SUBJECTS, default="other")
    message = models.TextField(max_length=4000)
    created_at = models.DateTimeField(auto_now_add=True)
    handled = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_subject_display()} : {self.name}"
