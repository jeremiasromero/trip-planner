import logging

import requests as http_requests
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import TripPlanRequestSerializer
from .trip_planner import plan_trip

logger = logging.getLogger(__name__)


class PlanTripView(APIView):
    def post(self, request):
        serializer = TripPlanRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = plan_trip(serializer.validated_data)
        except ValueError as exc:
            return Response(
                {"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST
            )
        except http_requests.RequestException as exc:
            logger.exception("External API call failed")
            return Response(
                {"error": f"External service error: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception:
            logger.exception("Trip planning failed")
            return Response(
                {"error": "An unexpected error occurred while planning the trip."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(result, status=status.HTTP_200_OK)
