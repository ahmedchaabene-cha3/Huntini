"""Pagination optionnelle des listes de l'API.

La pagination ne s'active que si le parametre ``?page=`` est fourni : les clients qui
attendent une liste complete (tableaux de bord, tests existants) ne changent pas.
Le numero de page est tolerant (``Paginator.get_page``) : une valeur invalide renvoie la
premiere page et une valeur trop grande la derniere, plutot qu'une erreur 404.
"""
from django.core.paginator import Paginator
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class OptionalPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        if self.page_query_param not in request.query_params:
            return None
        self.request = request
        paginator = Paginator(queryset, self.get_page_size(request))
        self.page = paginator.get_page(request.query_params.get(self.page_query_param))
        return list(self.page)

    def get_paginated_response(self, data):
        return Response(self.envelope(data))

    def envelope(self, data, **extra):
        paginator = self.page.paginator
        return {
            "count": paginator.count,
            "page": self.page.number,
            "pages": paginator.num_pages,
            "page_size": paginator.per_page,
            "results": data,
            **extra,
        }


def paginate(request, items, serialize=lambda rows: rows, page_size=None, **extra):
    """Pagine une liste ou un queryset dans une APIView (meme format que les vues generiques).

    Sans ``?page=`` : renvoie la liste complete serialisee, comme avant.
    """
    pager = OptionalPagination()
    if page_size:
        pager.page_size = page_size
    rows = pager.paginate_queryset(items, request)
    if rows is None:
        return Response(serialize(items) if not extra else {"results": serialize(items), **extra})
    return Response(pager.envelope(serialize(rows), **extra))
