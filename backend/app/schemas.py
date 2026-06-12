from app.models import PaymentType
from decimal import Decimal
import uuid
from sqlmodel import SQLModel

#intermediary models for easy access to frontend 
class InventoryPublicWithRelations(SQLModel):
    product_id: uuid.UUID
    location_id: uuid.UUID
    quantity: Decimal
    lot: str | None
    product_name: str
    product_sku: str
    location_name: str

class ProductSaleInput(SQLModel):
    sku: str
    quantity: Decimal
    unit_price: Decimal

class POSSaleCreate(SQLModel):
    location_id: uuid.UUID
    payment_type: PaymentType
    items: list[ProductSaleInput]