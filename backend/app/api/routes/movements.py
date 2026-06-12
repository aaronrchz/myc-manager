from typing import Any
from fastapi import APIRouter, HTTPException, status
from app.api.deps import SessionDep, CurrentUser, check_permissions
from app.models import (
    MovementPublic, 
    MovementCreate, 
    MovementType, 
    MovementReason,
)
from app.schemas import InventoryPublicWithRelations
from app.services import inventory_manager
from app.crud import check_user_location_access

router = APIRouter(prefix="/movements", tags=["movements"])

@router.post("/register", response_model=MovementPublic)
def create_inventory_movement(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    movement_in: MovementCreate  # <-- Ya contiene el campo 'sku: str'
) -> Any:
    """
    Endpoint dinámico que valida permisos cruzando el tipo y la razón del movimiento.
    """
    if not current_user.is_superuser:
        # Validación de sucursal física
        has_access = check_user_location_access(
            session=session, 
            user_id=current_user.id, 
            location_id=movement_in.location_id
        )   
        if not has_access:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Operación rechazada. No tienes acceso autorizado a la locación solicitada."
            )
        
        # Validaciones de RBAC (Role-Based Access Control) según el subtipo
        if movement_in.movement_subtype == MovementReason.SALE:
            if check_permissions("Ventas") is None:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes el permiso de 'Ventas'...")

        elif movement_in.movement_subtype == MovementReason.RESTOCK:
            if check_permissions("Restock") is None:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes el permiso de 'Restock'...")

        elif movement_in.movement_subtype == MovementReason.RETURN:
            if check_permissions("Consultar inventario") is None and check_permissions("Modificar inventario") is None:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Se requiere permiso para gestionar retornos...")

        elif movement_in.movement_subtype in [
            MovementReason.DECREASE, 
            MovementReason.RECALL, 
            MovementReason.ADJUSTMENT_IN, 
            MovementReason.ADJUSTMENT_OUT
        ]:
            if check_permissions("Modificar inventario") is None:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operación rechazada. Solo personal con permiso...")
                
    # Si pasa las alcabalas de seguridad, va a la capa transaccional
    try:
        # Aquí adentro es donde desglosaremos el SKU usando tu utilería
        movement = inventory_manager.process_inventory_transaction(
            session=session,
            movement_in=movement_in,
            user_id=current_user.id,
            movement_type_enum=MovementType
        )
        return MovementPublic(
            id=movement.id,
            location_id=movement.location_id,
            quantity=movement.quantity,
            movement_type=movement.movement_type,
            movement_subtype=movement.movement_subtype,
            invoice=movement.invoice,
            observations=movement.observations,
            created_at=movement.created_at,
            sku=movement_in.sku ,
            user_id=current_user.id,  
            product_id=movement.product_id
        )
    except HTTPException as http_ex:
        raise http_ex
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error interno al procesar la transacción de stock: {e}"
        )

