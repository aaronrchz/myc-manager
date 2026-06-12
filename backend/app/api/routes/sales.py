from typing import Any
from fastapi import APIRouter, HTTPException, status, BackgroundTasks
from app.api.deps import SessionDep, CurrentUser, check_permissions
from app.schemas import POSSaleCreate
from app.models import SalePublic
from app.crud import process_pos_sale
from app.errors import InsufficientStockError 
from app.services.ticket_generation import generate_sale_ticket_pdf
router = APIRouter(prefix="/sales", tags=["sales"])

@router.post("/", response_model=SalePublic, status_code=status.HTTP_201_CREATED)
def create_pos_sale(*, session: SessionDep, current_user: CurrentUser, sale_in: POSSaleCreate, background_tasks: BackgroundTasks) -> Any:
    """Procesa un carrito de ventas traduciendo errores de dominio a respuestas HTTP."""
    if not current_user.is_superuser and check_permissions("Registrar ventas") is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Tu rol no cuenta con el permiso de 'Registrar ventas'."
        )
        
    try:
        sale = process_pos_sale(session=session, sale_data=sale_in, current_user_id=current_user.id)

        background_tasks.add_task(generate_sale_ticket_pdf, sale_id=sale.id, session=session)
        return sale
    except InsufficientStockError as ise:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ise.message
        )
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error crítico en la transacción de venta: {e}"
        )