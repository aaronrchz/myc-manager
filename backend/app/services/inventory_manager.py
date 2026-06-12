import uuid
from decimal import Decimal
from typing import Any
from fastapi import HTTPException, status
from sqlmodel import Session

from app.crud import (
    fetch_single_inventory_stock,
    create_or_update_inventory_stock,
    register_stock_movement
)
# 1. IMPORTACIÓN: Traemos tu utilería para resolver el SKU
from app.crud import fetch_product 
from app.models import Movement, MovementCreate, InventoryCreate

def process_inventory_transaction(
    *, session: Session, movement_in: MovementCreate, user_id: uuid.UUID, movement_type_enum: Any
) -> Movement:
    """
    SERVICIO MAESTRO: Coordina la lógica de negocio del inventario.
    Afecta el stock real y registra la auditoría en una sola transacción.
    """
    # 1. Resolvemos el SKU usando tu utilería polimórfica
    product_db = fetch_product(session=session, sku=movement_in.sku)
    if not product_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"El SKU '{movement_in.sku}' no corresponde a ningún producto registrado."
        )
    
    resolved_product_id = product_db.id

    # 2. Buscamos el registro de existencias usando el ID real
    current_inventory = fetch_single_inventory_stock(
        session=session, 
        product_id=resolved_product_id, 
        location_id=movement_in.location_id
    )
    
    current_qty = current_inventory.quantity if current_inventory else Decimal("0.00")
    
    if movement_in.movement_type == movement_type_enum.INPUT:
        new_qty = current_qty + movement_in.quantity
    elif movement_in.movement_type == movement_type_enum.OUTPUT:
        new_qty = current_qty - movement_in.quantity
        if new_qty < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Stock insuficiente en esta locación. Disponible: {current_qty}, Solicitado: {movement_in.quantity}"
            )
    else:
        new_qty = movement_in.quantity 

    # 3. Guardamos o actualizamos la tabla física de Inventario
    inv_data = InventoryCreate(
        product_id=resolved_product_id,
        location_id=movement_in.location_id,
        quantity=new_qty,
        lot=movement_in.invoice 
    )
    create_or_update_inventory_stock(session=session, inventory_in=inv_data, created_by=user_id)
    
    # 4. CORRECCIÓN: Le pasamos el 'resolved_product_id' como un parámetro limpio a la función CRUD
    inserted_movement = register_stock_movement(
        session=session, 
        movement_in=movement_in, 
        product_id=resolved_product_id, # <-- Enviado de forma explícita y segura
        user_id=user_id
    )
    
    return inserted_movement