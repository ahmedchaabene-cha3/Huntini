"""Format d'erreur unique pour le frontend : {"detail": str, "errors": {champ: [messages]}}."""
from rest_framework.views import exception_handler as drf_handler


def exception_handler(exc, context):
    response = drf_handler(exc, context)
    if response is None:
        return None
    data = response.data
    if isinstance(data, dict) and set(data.keys()) <= {"detail", "code"}:
        response.data = {"detail": str(data.get("detail", "")), "errors": {}}
    elif isinstance(data, dict):
        errors = {k: [str(m) for m in (v if isinstance(v, list) else [v])] for k, v in data.items()}
        general = errors.pop("non_field_errors", None)
        detail = general[0] if general else "Certains champs sont à corriger."
        response.data = {"detail": detail, "errors": errors}
    elif isinstance(data, list):
        response.data = {"detail": str(data[0]) if data else "Requête invalide.", "errors": {}}
    return response
