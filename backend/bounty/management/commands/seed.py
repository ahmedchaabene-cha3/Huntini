"""Donnees de demonstration.

    python manage.py seed           # ajoute les donnees si la base est vide
    python manage.py seed --reset   # efface tout et recommence
    python manage.py seed --update  # ajoute recompenses et programmes recents sans rien effacer
"""
import hashlib
import struct
import zlib
from datetime import timedelta

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from bounty import constants as c
from bounty.models import Comment, Dispute, Program, Report
from bounty.services import create_reward
from contact.models import ContactMessage

DEMO_PASSWORD = "Huntini-demo-2026"


def demo_png(width=480, height=160):
    """Petite image PNG valide (fond sombre, deux bandes) pour illustrer une preuve."""
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    dark, light = bytes((0x13, 0x22, 0x2B)), bytes((0x6F, 0xDC, 0xDC))
    rows = [bytes(1) + (light if y in (40, 41, 100, 101) else dark) * width for y in range(height)]
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (bytes((0x89,)) + b"PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))


DEMO_PDF = "\n".join([
    "%PDF-1.4",
    "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
    "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj",
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj",
    "4 0 obj<</Length 74>>stream",
    "BT /F1 18 Tf 72 760 Td (Autorisation de tests - document de demonstration) Tj ET",
    "endstream endobj",
    "5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj",
    "trailer<</Root 1 0 R>>",
    "%%EOF",
]).encode("ascii")


STUDENTS = [
    ("nour_t", "nour.t@universite.example", "Étudiante en master cybersécurité. Web et API, surtout l'authentification."),
    ("sarra_h", "sarra.h@universite.example", "Pentest web, CTF le week-end."),
    ("yassine_k", "yassine.k@universite.example", ""),
    ("lina_m", "lina.m@etud.univ.example", ""),
    ("ali_s", "ali.s@universite.example", ""),
    ("hiba_m", "hiba.m@universite.example", ""),
    ("karim_d", "karim.d@etud.univ.example", ""),
    ("emna_r", "emna.r@universite.example", ""),
]

ORGS = [
    ("club_numerique", "Club Numérique Campus", "contact@club-numerique.example"),
    ("jeunes_codeurs", "Association Jeunes Codeurs", "bureau@jeunes-codeurs.example"),
    ("startlab", "StartLab", "security@startlab.example"),
    ("entraide", "Association Entraide Étudiante", "contact@entraide.example"),
    ("asu", "Association Sportive Universitaire", "asu@sport-univ.example"),
    ("cellule_insertion", "Cellule d'insertion professionnelle", "insertion@univ.example"),
    ("service_web", "Service web de l'université", "dsi@univ.example"),
    ("bde", "Bureau des étudiants", "bde@evenements-bde.example"),
]

# Champs de profil supplementaires, par pseudo.
PROFILES = {
    "nour_t": {
        "first_name": "Nour", "last_name": "Trabelsi", "show_real_name": True, "university": "Université Exemple",
        "field_of_study": "Cybersécurité", "study_level": "master1", "skills": ["web", "api", "code_review"],
        "website": "https://nour.example",
    },
    "sarra_h": {
        "first_name": "Sarra", "last_name": "Hamdi", "university": "Université Exemple",
        "field_of_study": "Réseaux et sécurité", "study_level": "ingenieur2", "skills": ["web", "crypto"],
    },
    "club_numerique": {
        "bio": "Club étudiant d'informatique : ateliers, hackathons et entraide sur le campus.",
        "org_type": "club", "city": "Tunis", "contact_person": "Responsable technique du club",
        "contact_email": "contact@club-numerique.example", "website": "https://club-numerique.example",
        "linkedin": "https://www.linkedin.com/company/club-numerique-exemple",
    },
    "jeunes_codeurs": {
        "bio": "Association qui initie les lycéens à la programmation.",
        "org_type": "association", "city": "Sfax", "website": "https://jeunes-codeurs.example",
    },
    "startlab": {
        "bio": "Startup de réservation de salles pour les équipes et les étudiants.",
        "org_type": "startup", "city": "Ariana", "contact_email": "security@startlab.example",
        "website": "https://startlab.example",
    },
    "entraide": {"org_type": "association", "city": "Tunis"},
    "asu": {"org_type": "association", "city": "Sousse"},
    "cellule_insertion": {"org_type": "university", "city": "Tunis"},
    "service_web": {"org_type": "university", "city": "Tunis"},
    "bde": {"org_type": "association", "city": "Tunis"},
}

FORBIDDEN = "Déni de service et tests de charge\nIngénierie sociale envers les membres\nScans automatisés massifs"
RULES = (
    "Utiliser uniquement vos propres comptes de test.\n"
    "Ne jamais consulter, modifier ou conserver les données d'un tiers.\n"
    "Ne pas divulguer la faille avant sa correction.\n"
    "Arrêter le test et signaler dès que la preuve est obtenue."
)

PROGRAMS = [
    ("club_numerique", "Portail du Club Numérique", "web",
     "Application de gestion des membres, des événements et des cotisations du club.",
     "app.club-numerique.example\napi.club-numerique.example",
     "admin.club-numerique.example\nmail.club-numerique.example", c.PROGRAM_PUBLISHED, 40),
    ("jeunes_codeurs", "Site de l'association", "web",
     "Site vitrine avec espace membre et formulaire d'adhésion.",
     "jeunes-codeurs.example\nmembres.jeunes-codeurs.example", "", c.PROGRAM_PUBLISHED, 60),
    ("startlab", "API de réservation", "api",
     "API REST de réservation de salles utilisée par l'application mobile de la startup.",
     "api.startlab.example", "staging.startlab.example", c.PROGRAM_PUBLISHED, 55),
    ("entraide", "Boutique solidaire", "web",
     "Boutique en ligne de fournitures à prix réduit, avec paiement à la livraison.",
     "boutique-entraide.example", "paiement.boutique-entraide.example", c.PROGRAM_PUBLISHED, 30),
    ("asu", "Portail des clubs sportifs", "web",
     "Inscriptions aux tournois et gestion des équipes.",
     "sport-univ.example", "", c.PROGRAM_PUBLISHED, 20),
    ("cellule_insertion", "Forum de l'emploi", "api",
     "API de dépôt de CV et de prise de rendez-vous avec les recruteurs.",
     "api.forum-emploi.example", "", c.PROGRAM_PUBLISHED, 12),
    ("service_web", "Intranet des services web", "web",
     "Intranet de l'université : annuaire, réservation de salles et actualités internes.",
     "intranet.univ.example", "", c.PROGRAM_PENDING, 3),
    ("bde", "Plateforme d'événements", "web",
     "Billetterie et inscriptions aux soirées et sorties du BDE.",
     "evenements-bde.example", "", c.PROGRAM_PENDING, 2),
    ("startlab", "Serrure connectée", "embedded",
     "Serrure Bluetooth des salles de réunion : firmware de test, sans clé de production.",
     "firmware serrure 2.1\napplication bluetooth", "serveur de mise à jour", c.PROGRAM_PUBLISHED, 8),
    ("service_web", "Assistant du campus", "ai",
     "Agent IA qui répond aux étudiants et réserve des salles, dans un bac à sable avec des données de test.",
     "agent de réservation\nassistant de questions", "modèle de base", c.PROGRAM_PUBLISHED, 5),
]

# Contenu du sas des programmes de demonstration : fichier de test ou acces de test.
ACCESS = {
    "Serrure connectée": {
        "file": ("serrure-2.1-test.bin", b"HUNTINI DEMO FIRMWARE 2.1\n" + bytes(range(256)) * 64),
        "access_notes": "Image flash de 16 Ko, à ouvrir avec binwalk ou Ghidra. Aucun matériel nécessaire.",
    },
    "Assistant du campus": {
        "access_notes": "Adresse : bac-a-sable.univ.example\nClé de test : demo-huntini (50 messages par jour).",
    },
}

STEPS_ENUM = (
    "1. Ouvrir /connexion avec un compte de test.\n"
    "2. Envoyer un email existant et un mauvais mot de passe.\n"
    "3. Envoyer un email inexistant.\n"
    "4. Comparer les réponses : le message d'erreur diffère."
)
GENERIC_STEPS = (
    "1. Se connecter avec le compte de test fourni.\n"
    "2. Rejouer la requête indiquée avec le paramètre modifié.\n"
    "3. Observer la réponse du serveur (capture jointe)."
)

def money(org_type):
    """Prime en dinars, aux montants conseilles pour ce type d'organisation."""
    amounts = zip(c.SEVERITY_POINTS, c.REWARD_SUGGESTED[org_type], strict=True)
    return {"reward_type": c.REWARD_MONEY, **{f"reward_{s}": n for s, n in amounts}}


# Recompenses par organisation ; absente : points seulement.
REWARDS = {
    "startlab": money("startup"),
    "cellule_insertion": money("university"),
    "service_web": money("university"),
    "club_numerique": money("club"),
    "jeunes_codeurs": {"reward_type": c.REWARD_CERTIFICATE, "reward_details": "Attestation signée par le bureau"},
    "entraide": {"reward_type": c.REWARD_GIFT, "reward_details": "Panier de fournitures de la boutique"},
}

# (auteur, programme, titre, owasp, gravite estimee, statut final, gravite retenue, cible, il y a N jours)
REPORTS = [
    ("nour_t", "Site de l'association", "Mauvaise configuration CORS", "A05", "medium", c.STATUS_FIXED, "medium", "membres.jeunes-codeurs.example/api/profil", 34),
    ("nour_t", "API de réservation", "Contournement d'authentification", "A07", "high", c.STATUS_FIXED, "high", "api.startlab.example/v2/login", 28),
    ("nour_t", "Portail du Club Numérique", "Fuite d'en-tête serveur", "A05", "low", c.STATUS_DUPLICATE, None, "app.club-numerique.example", 21),
    ("nour_t", "Portail du Club Numérique", "XSS stocké dans les commentaires", "A03", "high", c.STATUS_VALID, "high", "app.club-numerique.example/evenements/12", 14),
    ("nour_t", "Portail du Club Numérique", "Énumération de comptes à la connexion", "A07", "medium", c.STATUS_REVIEW, None, "app.club-numerique.example/connexion", 3),
    ("nour_t", "Portail du Club Numérique", "Injection SQL sur la recherche de membres", "A03", "critical", c.STATUS_NEW, None, "app.club-numerique.example/membres?q=", 1),
    ("sarra_h", "Boutique solidaire", "Injection SQL dans le filtre des produits", "A03", "critical", c.STATUS_FIXED, "critical", "boutique-entraide.example/produits", 26),
    ("sarra_h", "Site de l'association", "Accès aux adhésions d'autres membres", "A01", "high", c.STATUS_VALID, "high", "membres.jeunes-codeurs.example/adhesion/42", 18),
    ("sarra_h", "Forum de l'emploi", "Énumération des identifiants de CV", "A01", "medium", c.STATUS_VALID, "medium", "api.forum-emploi.example/cv/1001", 9),
    ("sarra_h", "Portail du Club Numérique", "IDOR sur les fiches de membres", "A01", "high", c.STATUS_NEW, None, "api.club-numerique.example/v1/membres/18", 0),
    ("yassine_k", "API de réservation", "Exécution de commande via l'export", "A03", "critical", c.STATUS_VALID, "critical", "api.startlab.example/v2/export", 24),
    ("yassine_k", "Portail des clubs sportifs", "Mot de passe par défaut sur l'espace capitaine", "A07", "medium", c.STATUS_FIXED, "medium", "sport-univ.example/capitaine", 16),
    ("yassine_k", "Boutique solidaire", "Version du serveur exposée", "A05", "low", c.STATUS_VALID, "low", "boutique-entraide.example", 11),
    ("lina_m", "Site de l'association", "XSS stocké dans la bio des membres", "A03", "high", c.STATUS_VALID, "high", "membres.jeunes-codeurs.example/profil", 22),
    ("lina_m", "Forum de l'emploi", "Absence de limitation sur la connexion", "A07", "medium", c.STATUS_VALID, "medium", "api.forum-emploi.example/auth", 13),
    ("lina_m", "Portail des clubs sportifs", "Liste des répertoires activée", "A05", "low", c.STATUS_FIXED, "low", "sport-univ.example/uploads/", 8),
    ("ali_s", "Boutique solidaire", "Modification du prix dans le panier", "A04", "high", c.STATUS_VALID, "high", "boutique-entraide.example/panier", 19),
    ("ali_s", "API de réservation", "Message d'erreur trop détaillé", "A05", "low", c.STATUS_VALID, "low", "api.startlab.example/v2/salles", 7),
    ("ali_s", "Site de l'association", "Redirection ouverte après connexion", "A01", "medium", c.STATUS_REFUSED, None, "jeunes-codeurs.example/connexion", 5),
    ("hiba_m", "Site de l'association", "Jeton de réinitialisation prévisible", "A07", "medium", c.STATUS_VALID, "medium", "jeunes-codeurs.example/mot-de-passe", 17),
    ("hiba_m", "Forum de l'emploi", "Cookies de session sans attribut Secure", "A05", "medium", c.STATUS_VALID, "medium", "api.forum-emploi.example", 10),
    ("karim_d", "Portail des clubs sportifs", "CSRF sur l'inscription aux tournois", "A01", "medium", c.STATUS_VALID, "medium", "sport-univ.example/tournois", 15),
    ("karim_d", "Boutique solidaire", "Adresse email visible dans le code source", "A05", "low", c.STATUS_VALID, "low", "boutique-entraide.example/contact", 6),
    ("emna_r", "Portail du Club Numérique", "Fichier robots.txt révélant des chemins", "A05", "low", c.STATUS_VALID, "low", "app.club-numerique.example/robots.txt", 4),
    ("emna_r", "API de réservation", "Absence d'en-tête HSTS", "A05", "low", c.STATUS_REVIEW, None, "api.startlab.example", 2),
]


class Command(BaseCommand):
    help = "Charge les données de démonstration de Huntini."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Efface les données existantes.")
        parser.add_argument("--update", action="store_true",
                            help="Ajoute à une base existante les récompenses et programmes de démonstration récents, "
                                 "sans rien effacer.")

    @staticmethod
    def create_program(owner, name, kind, desc, scope_in, scope_out, status, age):
        now = timezone.now()
        access = ACCESS.get(name, {})
        p = Program.objects.create(
            owner=owner, name=name, kind=kind, description=desc, scope_in=scope_in, scope_out=scope_out,
            forbidden=FORBIDDEN, rules=RULES, status=status, access_notes=access.get("access_notes", ""),
            **REWARDS.get(owner.username, {}),
            published_at=now - timedelta(days=age) if status == c.PROGRAM_PUBLISHED else None,
        )
        p.authorization.save("autorisation.pdf", ContentFile(DEMO_PDF), save=True)
        if "file" in access:
            filename, content = access["file"]
            p.asset_name, p.asset_size = filename, len(content)
            p.asset_sha256 = hashlib.sha256(content).hexdigest()
            p.asset.save(filename, ContentFile(content), save=True)
        Program.objects.filter(pk=p.pk).update(created_at=now - timedelta(days=age + 3))
        return p

    @staticmethod
    def seed_reward(reward, org):
        """Faille corrigee : recompense recue. Sinon : versee (nour_t), contestee (yassine_k) ou a verser."""
        report = reward.report
        reward.due_at = report.qualified_at
        events = [(org, f"Récompense à verser : {reward.label}.")]
        paid = (org, f"Récompense déclarée versée : {reward.label}.")
        if report.status == c.STATUS_FIXED:
            reward.status = c.REWARD_RECEIVED
            reward.paid_at = report.qualified_at + timedelta(days=2)
            reward.received_at = report.qualified_at + timedelta(days=3)
            events += [paid, (report.author, "Récompense reçue : l'étudiant confirme.")]
        elif report.author.username == "nour_t":
            reward.status = c.REWARD_PAID
            reward.paid_at = report.qualified_at + timedelta(days=2)
            events.append(paid)
        elif report.author.username == "yassine_k":
            reward.status = c.REWARD_DISPUTED
            reward.dispute_reason = "Faille validée il y a trois semaines, mais je n'ai toujours rien reçu."
            events.append((report.author, "Récompense contestée : l'équipe Huntini va arbitrer."))
        reward.save()
        for author, body in events:
            Comment.objects.create(report=report, author=author, is_system=True, body=body)
        Comment.objects.filter(report=report, body__startswith="Récompense").update(created_at=reward.due_at)

    def add_missing(self):
        """Complete les programmes et rapports de demonstration qui n'ont pas encore de recompense."""
        added = 0
        for owner, name, *rest in PROGRAMS:
            user = User.objects.filter(username=owner, role=User.Role.ORGANIZATION).first()
            if name in ACCESS and user and not Program.objects.filter(owner=user, name=name).exists():
                self.create_program(user, name, *rest)
                added += 1
        programs = 0
        for owner, name, *_ in PROGRAMS:
            if owner in REWARDS:
                programs += Program.objects.filter(
                    owner__username=owner, name=name, reward_type=c.REWARD_NONE
                ).update(**REWARDS[owner])
        rewards = 0
        for author, program, title, *_ in REPORTS:
            report = Report.objects.filter(
                author__username=author, program__name=program, title=title, reward__isnull=True
            ).select_related("program__owner").first()
            if report is None or report.reward_offer.get("type", c.REWARD_NONE) != c.REWARD_NONE:
                continue
            report.reward_offer = report.program.reward_offer
            Report.objects.filter(pk=report.pk).update(reward_offer=report.reward_offer)
            reward = create_reward(report) if report.status in c.VALIDATED_STATUSES else None
            if reward:
                self.seed_reward(reward, report.program.owner)
                rewards += 1
        self.stdout.write(self.style.SUCCESS(f"Ajouts : {added} nouveaux programmes ; récompenses sur {programs} programmes et {rewards} rapports."))

    @transaction.atomic
    def handle(self, *args, **opts):
        if opts["update"]:
            self.add_missing()
            return
        if opts["reset"]:
            ContactMessage.objects.all().delete()
            Dispute.objects.all().delete()
            Comment.objects.all().delete()
            Report.objects.all().delete()
            Program.objects.all().delete()
            User.objects.all().delete()
        elif User.objects.exists():
            self.stdout.write(self.style.WARNING("Base déjà remplie : utilisez --reset pour recommencer."))
            return

        now = timezone.now()
        users = {}

        admin = User.objects.create_superuser("admin", "admin@huntini.example", DEMO_PASSWORD)
        admin.display_name = "Équipe Huntini"
        admin.email_verified = True
        admin.save()

        for username, email, bio in STUDENTS:
            users[username] = User.objects.create_user(
                username, email, DEMO_PASSWORD, role=User.Role.STUDENT, bio=bio, email_verified=True,
                **PROFILES.get(username, {}),
            )
        for username, name, email in ORGS:
            users[username] = User.objects.create_user(
                username, email, DEMO_PASSWORD, role=User.Role.ORGANIZATION, display_name=name, email_verified=True,
                **PROFILES.get(username, {}),
            )

        programs = {}
        for owner, name, kind, desc, scope_in, scope_out, status, age in PROGRAMS:
            p = self.create_program(users[owner], name, kind, desc, scope_in, scope_out, status, age)
            programs[name] = p

        for author, prog, title, owasp, sev_est, final, sev_final, target, days in REPORTS:
            program = programs[prog]
            created = now - timedelta(days=days, hours=3)
            r = Report.objects.create(
                program=program, author=users[author], title=title, target_url=target, owasp=owasp,
                severity_estimated=sev_est,
                reward_offer=program.reward_offer,
                steps=STEPS_ENUM if "Énumération de comptes" in title else GENERIC_STEPS,
                impact="Un attaquant peut exploiter la faille sans compte privilégié.",
                attachment_name="capture-reponses-connexion.png" if "Énumération de comptes" in title else "",
            )
            org = program.owner
            Comment.objects.create(report=r, author=r.author, is_system=True,
                                   body="Rapport envoyé. Vérification automatique : cible dans le périmètre.")
            fields = {"created_at": created, "updated_at": created}
            if final != c.STATUS_NEW:
                Comment.objects.create(report=r, author=org, is_system=True, body="Rapport pris en charge : statut « En analyse ».")
            if final in (c.STATUS_VALID, c.STATUS_FIXED):
                pts = c.SEVERITY_POINTS[sev_final]
                fields.update(severity_final=sev_final, points=pts, qualified_at=created + timedelta(days=2, hours=5))
                Comment.objects.create(report=r, author=org, is_system=True,
                                       body=f"Faille validée (gravité {dict(c.SEVERITY_CHOICES)[sev_final]}) : {pts} points crédités.")
            if final == c.STATUS_FIXED:
                fields["fixed_at"] = created + timedelta(days=6)
                Comment.objects.create(report=r, author=org, is_system=True, body="Faille marquée comme corrigée.")
            if final in (c.STATUS_REFUSED, c.STATUS_DUPLICATE):
                fields["qualified_at"] = created + timedelta(days=3)
                label = "refusé" if final == c.STATUS_REFUSED else "classé en doublon"
                Comment.objects.create(report=r, author=org, is_system=True, body=f"Rapport {label}.")
            fields["status"] = final
            Report.objects.filter(pk=r.pk).update(**fields)
            r.refresh_from_db()
            reward = create_reward(r) if final in c.VALIDATED_STATUSES else None
            if reward:
                self.seed_reward(reward, org)
            Comment.objects.filter(report=r).update(created_at=created)

            if title == "Énumération de comptes à la connexion":
                png = demo_png()
                r.attachment.save("capture.png", ContentFile(png), save=False)
                Report.objects.filter(pk=r.pk).update(attachment=r.attachment.name, attachment_size=len(png))
                Comment.objects.create(report=r, author=r.author, body="Rapport envoyé avec la capture des deux réponses du serveur.")
                Comment.objects.create(report=r, author=org, body="Reproduit de notre côté. Pouvez-vous préciser le navigateur utilisé ?")
                cs = list(Comment.objects.filter(report=r, is_system=False).order_by("pk"))
                Comment.objects.filter(pk=cs[0].pk).update(created_at=now - timedelta(days=2))
                Comment.objects.filter(pk=cs[1].pk).update(created_at=now - timedelta(days=1))
            if title == "Fuite d'en-tête serveur":
                Dispute.objects.create(
                    report=r, contested_status=c.STATUS_DUPLICATE,
                    reason="Le rapport cité comme original porte sur un autre sous-domaine (api.) : "
                           "la fuite signalée ici concerne app.club-numerique.example.",
                )
                Comment.objects.create(report=r, author=r.author, is_system=True,
                                       body="Décision contestée : l'équipe Huntini va arbitrer.")

        self.stdout.write(self.style.SUCCESS(
            f"Données chargées : {User.objects.count()} comptes, {Program.objects.count()} programmes, "
            f"{Report.objects.count()} rapports. Mot de passe des comptes de démonstration : {DEMO_PASSWORD}"
        ))
