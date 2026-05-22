import uuid
from datetime import datetime, timezone

from pydantic import EmailStr
from sqlalchemy import DateTime, Index, text
from sqlmodel import Field, Relationship, SQLModel, Column, JSON
from decimal import Decimal
from enum import Enum

def get_datetime_utc() -> datetime:
    return datetime.now(timezone.utc)


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)
    permissions: list[str] = []


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore[assignment]
    password: str | None = Field(default=None, min_length=8, max_length=128)
    permissions: list[str] = Field(default=[] ) 


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    created_at: datetime | None = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )
    items: list["Item"] = Relationship(back_populates="owner", cascade_delete=True)
    permissions: list[str] = Field(default=[], sa_column=Column(JSON))


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    created_at: datetime | None = None
    permissions: list[str] = []


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(ItemBase):
    title: str | None = Field(default=None, min_length=1, max_length=255)  # type: ignore[assignment]


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime | None = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime | None = None


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)

# MyC DB Schema

# constant data


class PaymentType(str, Enum):
    CASH = "Efectivo"
    DEBIT = "Débito"
    CREDIT = "Crédito"
    TRANSFER = "Transferencia"

class MovementType(str, Enum):
    INPUT = "Entrada"
    OUTPUT = "Salida"

class MovementReason(str, Enum):
    # Entradas
    RESTOCK = "Compra/Restock"
    RETURN = "Devolución de Cliente"
    ADJUSTMENT_IN = "Ajuste de Inventario (Entrada)"
    # Salidas
    SALE = "Venta"
    DECREASE = "Mermas/Daños"
    RECALL = "Retiro de Proveedor"
    ADJUSTMENT_OUT = "Ajuste de Inventario (Salida)"

class UnitType(str, Enum):
    PIECE = "Pz"
    KG = "Kg"
    LITER = "L"
    METER = "M"

# Locations
class LocationBase(SQLModel):
    name: str
    addr: str

class LocationCreate(LocationBase):
    pass

class LocationUpdate(SQLModel):
    name: str | None = Field(default= None)
    addr: str | None = Field(default=None)

class LocationPublic (LocationBase):
    pass

# Db table
class Location(LocationBase, table =True):
    id: uuid.UUID = Field(default_factory= uuid.uuid4, primary_key=True)
    created_by: uuid.UUID = Field(foreign_key="user.id")

# Products
class ProductBase(SQLModel):
    name: str =  Field(min_length=8, max_length=128, index=True)
    sku: str = Field(index=True, unique=True, min_length=3, max_length=20)
    barcode: str | None = Field(default=None, max_length=43)
    brand: str = Field(default= "Generic")
    unit_price: Decimal = Field(max_digits=10, decimal_places=2)
    unit: UnitType
    minimum_stock: Decimal = Field(max_digits=10, decimal_places=2)

class ProductCreate(ProductBase):
    sku: str | None = Field(default=None, min_length=3, max_length=20)

class ProductUpdate(SQLModel):
    name: str | None=  Field( default=None ,min_length=8, max_length=128, index=True)
    barcode: str | None = Field(default=None, max_length=43)
    brand: str | None = Field(default= None)
    unit_price: Decimal | None = Field(default=None ,max_digits=10, decimal_places=2)
    unit: UnitType | None = Field(default= None)
    minimum_stock: Decimal | None = Field(default=None,max_digits=10, decimal_places=2)


class ProductPublic(ProductBase):
    
    class Config:
        from_attributes = True

class Product(ProductBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),
    )
    barcode: str | None = Field(default=None, max_length=43, sa_column_kwargs={"unique": False})

    __table_args__ = (
        Index(
            "idx_unique_barcode_not_null",
            "barcode",
            unique=True,
            postgresql_where=(text("barcode IS NOT NULL")), # Solo en Postgres
        ),
    )

# Inventory
class InventoryBase(SQLModel):
    quantity: Decimal = Field(max_digits=10, decimal_places=2)
    lot: str | None

class InventoryCreate(InventoryBase):
    product_id: uuid.UUID
    location_id: uuid.UUID

class InventoryUpdate(SQLModel):
    product_id: uuid.UUID
    location_id: uuid.UUID
    quantity: Decimal |  None = Field(default=None,max_digits=10, decimal_places=2)
    lot: str | None = Field(default=None)

class InventoryPublic(InventoryCreate):
    pass
    
class Inventory(InventoryBase, table=True):
    product_id: uuid.UUID = Field(foreign_key="product.id", primary_key=True, ondelete="CASCADE")
    location_id: uuid.UUID = Field(foreign_key="location.id", primary_key=True, ondelete="CASCADE")
    created_by: uuid.UUID = Field(foreign_key="user.id")

# inventory movements:
class MovementBase(SQLModel):
    quantity: Decimal = Field(max_digits=10, decimal_places=2)
    invoice: str | None
    movement_type: MovementType  
    movement_subtype: MovementReason 
    observations: str | None

class MovementCreate(MovementBase):
    product_id: uuid.UUID
    location_id:uuid.UUID

class MovementUpdate(SQLModel):
    id: uuid.UUID
    product_id: uuid.UUID | None = Field(default=None)
    location_id:uuid.UUID | None = Field(default=None)
    quantity: Decimal | None = Field(default=None, max_digits=10, decimal_places=2)
    invoice: str | None = Field(default=None)
    movement_type: MovementType | None = Field(default=None)
    movement_subtype: MovementReason | None = Field(default=None)
    observations: str | None = Field(default=None)

class MovementPublic(MovementCreate):
    created_at: datetime
    user_id: uuid.UUID

class Movement(MovementBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    product_id: uuid.UUID = Field(foreign_key="product.id")
    location_id: uuid.UUID = Field(foreign_key="location.id")
    user_id: uuid.UUID = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=get_datetime_utc, sa_type=DateTime(timezone=True))

# sales
class SaleBase(SQLModel):
    subtotal: Decimal = Field(max_digits=10, decimal_places=2)
    iva: Decimal = Field(max_digits=10, decimal_places=2)
    payment_type: PaymentType 
    total: Decimal = Field(max_digits=10, decimal_places=2)

class SaleCreate(SaleBase):
    pass

class SaleUpdate(SQLModel):
    id: uuid.UUID
    subtotal: Decimal | None = Field(default= None,max_digits=10, decimal_places=2)
    iva: Decimal | None = Field(default=None,max_digits=10, decimal_places=2)
    payment_type: PaymentType | None =  Field(default=None)
    total: Decimal | None = Field(default=None,max_digits=10, decimal_places=2)

class SalePublic(SaleCreate):
    created_at: datetime
    id: uuid.UUID

class Sale(SaleBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=get_datetime_utc, sa_type=DateTime(timezone=True))

# sales rows
class SaleItemBase(SQLModel):
    unit_price_at_sale: Decimal = Field(max_digits=10, decimal_places=2)

class SaleItemCreate(SaleItemBase):
    sale_id: uuid.UUID
    product_id: uuid.UUID
    movement_id:  uuid.UUID

class SaleItemUpdate(SQLModel):
    sale_id: uuid.UUID 
    product_id: uuid.UUID | None = Field(default=None)
    movement_id:  uuid.UUID  | None = Field(default=None)
    unit_price_at_sale: Decimal | None= Field(default=None, max_digits=10, decimal_places=2)

class SaleItemPublic(SaleItemCreate):
    pass

class SaleItem(SaleItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    sale_id: uuid.UUID = Field(foreign_key="sale.id", ondelete="CASCADE")
    product_id: uuid.UUID = Field(foreign_key="product.id")
    movement_id: uuid.UUID = Field(foreign_key="movement.id", ondelete="CASCADE")

# intermediate table user assigned locations

class UserLocationAccess(SQLModel, table=True):
    user_id: uuid.UUID = Field(foreign_key="user.id", primary_key=True, ondelete="CASCADE")
    location_id: uuid.UUID = Field(foreign_key="location.id", primary_key=True, ondelete="CASCADE")

    assigned_at: datetime = Field(default_factory=get_datetime_utc, sa_type=DateTime(timezone=True))
    assigned_by: uuid.UUID = Field(foreign_key="user.id")

class UserLocationAccessCreate(SQLModel):
    user_id: uuid.UUID
    location_id: uuid.UUID

class UserLocationAccessUpdate(SQLModel):
    user_id: uuid.UUID | None = Field(default=None)
    location_id: uuid.UUID | None = Field(None)

class UserLocationAccessPublic(UserLocationAccessCreate):
    pass
