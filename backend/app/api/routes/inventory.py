from fastapi import APIRouter, HTTPException, status
from typing import Any
from app.api.deps import SessionDep, CurrentUser, check_permissions
from app.schemas import InventoryPublicWithRelations
from app.crud import fetch_inventory_with_relations
import logging

router = APIRouter(prefix="/inventory", tags=["inventory"])
logger = logging.getLogger(__name__)

@router.get("/", response_model=list[InventoryPublicWithRelations])
def read_inventory_with_relations(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    skip: int = 0,
    limit: int = 100
) -> Any:
    """
    Retorna el inventario cruzado con nombres. 
    Si no es superuser, se filtra estrictamente por las locaciones a las que el usuario tiene acceso.
    """
    if not current_user.is_superuser and check_permissions("Consultar inventario") is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="No tienes el permiso global de 'Consultar inventario'."
        )

    try:
        if current_user.is_superuser:
            result = fetch_inventory_with_relations(session=session, skip=skip, limit=limit, fetch_all= current_user.is_superuser)
        else:
            result = fetch_inventory_with_relations(session=session, skip=skip, limit=limit, user_id=current_user.id, fetch_all=current_user.is_superuser)
        return result
    except Exception as e:
            logger.error(f'error while fetching products: {e}')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)