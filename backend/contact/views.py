from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ContactMessage


class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["name", "email", "subject", "message"]

    def validate_message(self, v):
        if len(v.strip()) < 20:
            raise serializers.ValidationError("Votre message est un peu court (20 caractères minimum).")
        return v.strip()


class ContactView(APIView):
    throttle_scope = "contact"

    def post(self, request):
        ser = ContactSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response({"detail": "Message envoyé. Nous répondons sous 48 h ouvrées."}, status=status.HTTP_201_CREATED)
