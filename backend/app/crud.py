import uuid
from typing import Any

from sqlmodel import Session, select

from app.core.security import get_password_hash, verify_password
from app.models import (Item,
                        ItemCreate,
                        User,
                        UserCreate,
                        UserUpdate,
                        Location,
                        LocationPublic,
                        LocationCreate,
                        LocationUpdate,
                        UserLocationAccessCreate,
                        UserLocationAccess,
                        UserLocationAccessUpdate,
                        Product,
                        ProductCreate,
                        ProductUpdate,
                        ProductPublic,
                        InventoryCreate,
                        Inventory,
                        InventoryPublic,
                        InventoryUpdate,
                        Movement,
                        MovementCreate,
                        MovementPublic,
                        MovementUpdate,
                        Sale,
                        SaleItem,
                        Inventory,
                        MovementType,
                        MovementReason
                        )

from app.schemas import POSSaleCreate, InventoryPublicWithRelations
from app.errors import InsufficientStockError, BusinessLogicError
from decimal import Decimal


def create_user(*, session: Session, user_create: UserCreate) -> User:
    db_obj = User.model_validate(
        user_create, update={"hashed_password": get_password_hash(user_create.password)}
    )
    session.add(db_obj)
    session.commit()
    session.refresh(db_obj)
    return db_obj


def update_user(*, session: Session, db_user: User, user_in: UserUpdate) -> Any:
    user_data = user_in.model_dump(exclude_unset=True)
    extra_data = {}
    if "password" in user_data:
        password = user_data["password"]
        hashed_password = get_password_hash(password)
        extra_data["hashed_password"] = hashed_password
    db_user.sqlmodel_update(user_data, update=extra_data)
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user


def get_user_by_email(*, session: Session, email: str) -> User | None:
    statement = select(User).where(User.email == email)
    session_user = session.exec(statement).first()
    return session_user


# Dummy hash to use for timing attack prevention when user is not found
# This is an Argon2 hash of a random password, used to ensure constant-time comparison
DUMMY_HASH = "$argon2id$v=19$m=65536,t=3,p=4$MjQyZWE1MzBjYjJlZTI0Yw$YTU4NGM5ZTZmYjE2NzZlZjY0ZWY3ZGRkY2U2OWFjNjk"


def authenticate(*, session: Session, email: str, password: str) -> User | None:
    db_user = get_user_by_email(session=session, email=email)
    if not db_user:
        # Prevent timing attacks by running password verification even when user doesn't exist
        # This ensures the response time is similar whether or not the email exists
        verify_password(password, DUMMY_HASH)
        return None
    verified, updated_password_hash = verify_password(password, db_user.hashed_password)
    if not verified:
        return None
    if updated_password_hash:
        db_user.hashed_password = updated_password_hash
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
    return db_user


def create_item(*, session: Session, item_in: ItemCreate, owner_id: uuid.UUID) -> Item:
    db_item = Item.model_validate(item_in, update={"owner_id": owner_id})
    session.add(db_item)
    session.commit()
    session.refresh(db_item)
    return db_item

def create_location(*, session: Session, location_in: LocationCreate, created_by: uuid.UUID) ->  Location:
    db_location = Location.model_validate(location_in, update={"created_by":created_by})
    session.add(db_location)
    session.commit()
    session.refresh(db_location)
    return db_location

def update_location(*, session: Session, db_location: Location, location_in: LocationUpdate )-> Location:
    update_dict = location_in.model_dump(exclude_unset=True)
    db_location.sqlmodel_update(update_dict)

    session.add(db_location)
    session.commit()
    session.refresh(db_location)

    return db_location

def delete_location(*, session: Session, db_location: Location) -> None:
    session.delete(db_location)

    session.commit()

def get_locations(*, session: Session, skip: int = 0, limit: int = 100)  -> list[Location] :
    statement = select(Location).offset(skip).limit(limit)

    result = session.exec(statement).all()

    return result

def get_location(*, session:Session, id: uuid.UUID) -> Location | None:
    location = session.get(Location, id)

    return location

def get_public_location(*, session:Session, id: uuid.UUID) -> LocationPublic | None:
    location = session.get(Location, id)
    if location is not None:
        public_location = LocationPublic(name=location.name, addr=location.addr)
        return public_location
    return None

def get_location_by_name(*, session: Session, name: str) -> Location | None:
    statement = select(Location).where(Location.name == name)

    result = session.exec(statement).first()

    return result

def get_user_location_access(*, session: Session, skip=0, limit = 100) -> list[UserLocationAccess] :
    statement = select(UserLocationAccess).offset(skip).limit(limit)

    result = session.exec(statement).all()

    return result

def get_specific_user_location_access(*, session: Session, user_id: uuid.UUID, location_id: uuid.UUID) -> UserLocationAccess | None:
    access = session.get(UserLocationAccess, (user_id, location_id))
    return access

def create_user_location_access(*, session: Session, access_in: UserLocationAccessCreate, assigned_by: uuid.UUID) -> UserLocationAccess :
    db_user_access_location = UserLocationAccess.model_validate(access_in, update={"assigned_by": assigned_by})

    session.add(db_user_access_location)
    session.commit()
    session.refresh(db_user_access_location)

    return db_user_access_location

def update_user_location_access(*, session: Session, db_access: UserLocationAccess, access_in: UserLocationAccessUpdate) -> UserLocationAccess :
    update_dict = access_in.model_dump(exclude_unset=True)

    update_dict.pop("assigned_by")
    db_access.sqlmodel_update(update_dict)

    session.add(db_access)
    session.commit()
    session.refresh(db_access)

    return db_access

def delete_user_access_location(*, session: Session, db_accsess: UserLocationAccess) -> None :
    session.delete(db_accsess)

    session.commit()


def get_loation_access_by_user(*, session: Session, user_id: uuid.UUID) -> list[UserLocationAccess] :
    statement = select(UserLocationAccess).where(user_id)

    result = session.exec(statement).all()

    return result

def get_user_accesible_locations(*, session: Session, user_id: uuid.UUID) -> list[Location] :
    access_statement = (select(Location)
                        .join(UserLocationAccess,  Location.id == UserLocationAccess.location_id)
                        .where(UserLocationAccess.user_id == user_id))
    
    locations = session.scalars(access_statement).all()
    
    return locations

def get_users_with_access_location(*, session: Session, location_id: uuid.UUID, skip: int = 0, limit = 100) -> list[UserLocationAccess]:
    access_statement = select(UserLocationAccess).where(UserLocationAccess.location_id == location_id).offset(skip).limit(limit)

    location_access = session.exec(access_statement).all()

    return location_access

# Product Catalg seciton 
def fetch_public_product_data(*, session: Session, skip: int= 0, limit: int =  100) -> list[ProductPublic]:
    statement = select (Product).offset(skip).limit(limit)

    products_db = session.exec(statement).all()

    products_public = [ProductPublic.model_validate(p) for p in products_db]

    return products_public

def fetch_single_product_public_data(*, session: Session, 
                                     id: uuid.UUID | None = None,
                                     barcode: str | None = None,
                                     sku: str | None = None)-> ProductPublic | None:
    if id is not None:
        statement = select(Product).where(Product.id == id)
    elif sku is not None:
        statement = select(Product).where(Product.sku == sku)
    elif barcode is not None:
        statement = select(Product).where(Product.barcode == barcode)
    else :
        return None
    
    product_db = session.exec(statement).first()

    if product_db is not None:
        pubic_product = ProductPublic.model_validate(product_db)
        return pubic_product
    else:
        return None

def fetch_products(*, session: Session, skip: int = 0, limit: int = 100) -> list[Product]:
    statement = select(Product).offset(skip).limit(limit)

    products = session.exec(statement).all()

    return products

def fetch_product(*, session: Session,
                                     id: uuid.UUID | None = None,
                                     barcode: str | None = None,
                                     sku: str | None = None) -> Product | None:
    if id is not None:
        statement = select(Product).where(Product.id == id)
    elif sku is not None:
        statement = select(Product).where(Product.sku == sku)
    elif barcode is not None:
        statement = select(Product).where(Product.barcode == barcode)
    else :
        return None
    
    product_db = session.exec(statement).first()
    return product_db

def create_product (*, session: Session, product_in: ProductCreate, created_by: uuid.UUID) -> Product:
    product_db = Product.model_validate(product_in, update={"created_by": created_by})

    session.add(product_db)
    session.commit()
    session.refresh(product_db)
    
    return product_db

def update_product(*, session: Session, product_db: Product, product_in: ProductUpdate) -> Product:
    update_dict = product_in.model_dump(exclude_unset=True)
    product_db.sqlmodel_update(update_dict)

    session.add(product_db)
    session.commit()
    session.refresh(product_db)

    return product_db

def delete_product(*, session: Session, db_product: Product) -> None:
    session.delete(db_product)
    session.commit()

def fetch_last_generated_product_sku(*, session: Session,)-> str | None:
    statement = (
    select(Product.sku)
    .where(Product.sku.like("PROD-%"))
    .order_by(Product.sku.desc())
    .limit(1)
    )

    sku = session.exec(statement).first()

    return sku

#inventory
def fetch_inventory_list(*, session: Session, skip: int = 0, limit: int = 100) -> list[Inventory]:
    statement = select(Inventory).offset(skip).limit(limit)
    return session.exec(statement).all()

def fetch_single_inventory_stock(*, session: Session, product_id: uuid.UUID, location_id: uuid.UUID) -> Inventory | None:
    """
    Busca un registro de stock específico usando la llave compuesta (Producto + Locación).
    """
    statement = select(Inventory).where(
        Inventory.product_id == product_id,
        Inventory.location_id == location_id
    )
    return session.exec(statement).first()

def create_or_update_inventory_stock(
    *, session: Session, inventory_in: InventoryCreate, created_by: uuid.UUID
) -> Inventory:
    """
    Función inteligente (Upsert) para Inventario.
    Si el producto ya tiene stock en esa zona, se actualiza/acumula. Si no, se crea la fila inicial.
    """
    inventory_db = fetch_single_inventory_stock(
        session=session, 
        product_id=inventory_in.product_id, 
        location_id=inventory_in.location_id
    )
    
    if inventory_db:
        # Si ya existe, actualizamos los datos pasados (como el lote o re-escribir cantidad neta si es un ajuste directo)
        update_data = inventory_in.model_dump(exclude_unset=True)
        inventory_db.sqlmodel_update(update_data)
    else:
        # Si no existe, instanciamos la fila primaria compuesta
        inventory_db = Inventory.model_validate(inventory_in, update={"created_by": created_by})
        
    session.add(inventory_db)
    session.commit()
    session.refresh(inventory_db)
    return inventory_db

#movement
def fetch_movements(*, session: Session, skip: int = 0, limit: int = 100) -> list[Movement]:
    statement = select(Movement).order_by(Movement.created_at.desc()).offset(skip).limit(limit)
    return session.exec(statement).all()

def fetch_movement_by_id(*, session: Session, movement_id: uuid.UUID) -> Movement | None:
    statement = select(Movement).where(Movement.id == movement_id)
    return session.exec(statement).first()

def fetch_movements_by_product(*, session: Session, product_id: uuid.UUID) -> list[Movement]:
    statement = select(Movement).where(Movement.product_id == product_id).order_by(Movement.created_at.desc())
    return session.exec(statement).all()

def register_stock_movement(
    *, 
    session: Session, 
    movement_in: MovementCreate, 
    product_id: uuid.UUID, # <-- Añadimos el parámetro formalmente aquí
    user_id: uuid.UUID
) -> Movement:
    """
    Registra el log/histórico del movimiento en el sistema mapeando el ID interno resuelto.
    """
    # Validamos el modelo final de la BD inyectando los datos de auditoría de manera limpia
    movement_db = Movement.model_validate(
        movement_in, 
        update={"user_id": user_id, "product_id": product_id},
        strict=False  # Le dice a Pydantic que ignore de forma segura el campo 'sku' del esquema de entrada
    )
    
    session.add(movement_db)
    session.commit()
    session.refresh(movement_db)
    return movement_db

def fetch_inventory_with_relations(*, session: Session, skip: int = 0, limit: int = 100, user_id: uuid.UUID | None= None, fetch_all: bool = False) -> list[InventoryPublicWithRelations]:
    """
    Trae el inventario cruzando los nombres de productos y locaciones para la UI.
    """
    statement = (
        select(
            Inventory.product_id,
            Inventory.location_id,
            Inventory.quantity,
            Inventory.lot,
            Product.name.label("product_name"),
            Product.sku.label("product_sku"),
            Location.name.label("location_name")
        )
        .join(Product, Inventory.product_id == Product.id)
        .join(Location, Inventory.location_id == Location.id)
    )

    if not fetch_all and user_id is not None:
        statement = statement.join(
            UserLocationAccess,
            (Inventory.location_id == UserLocationAccess.location_id) & 
            (UserLocationAccess.user_id == user_id)
        )

    statement = statement.offset(skip).limit(limit)
    results = session.exec(statement).all()
    
    return [InventoryPublicWithRelations.model_validate(r) for r in results]


# does the same as get_user_specific_location_access but whit boolean filter
def check_user_location_access(*, session: Session, user_id: uuid.UUID, location_id: uuid.UUID) -> bool:
    """
    Verifica si un usuario específico tiene acceso asignado a una locación.
    """
    statement = select(UserLocationAccess).where(
        UserLocationAccess.user_id == user_id,
        UserLocationAccess.location_id == location_id
    )
    result = session.exec(statement).first()
    return result is not None

def process_pos_sale(*, session: Session, sale_data: POSSaleCreate, current_user_id: uuid.UUID) -> Sale:
    """
    Registra de forma atómica una venta desde el POS usando SKUs.
    Traduce internamente los SKUs a IDs de producto de uso interno.
    """
    running_subtotal = Decimal("0.00")
    
    # Diccionario temporal para guardar la traducción SKU -> Product y no golpear la BD de más
    resolved_products: dict[str, Product] = {}
    
    # 1. Validar existencia de productos por SKU y revisar Stock disponible
    for item in sale_data.items:
        # Buscar el producto interno mediante el SKU público
        product = session.exec(
            select(Product).where(Product.sku == item.sku)
        ).first()
        
        if not product:
            raise BusinessLogicError(
                detail=f"El código/SKU '{item.sku}' no corresponde a ningún producto registrado."
            )
        
        # Guardamos el producto resuelto para usarlo en el paso de inserción
        resolved_products[item.sku] = product
        
        # Buscar existencias en la locación usando el ID interno del producto hallado
        inventory_record = session.exec(
            select(Inventory).where(
                Inventory.product_id == product.id,
                Inventory.location_id == sale_data.location_id
            )
        ).first()
        
        current_qty = inventory_record.quantity if inventory_record else Decimal("0.00")
        
        if current_qty < item.quantity:
            raise InsufficientStockError(
                product_name=product.name, 
                requested=float(item.quantity), 
                available=float(current_qty)
            )
            
    # 2. Inicializar el maestro de la Venta
    db_sale = Sale(
        user_id=current_user_id,
        payment_type=sale_data.payment_type,
        subtotal=Decimal("0.00"),
        iva=Decimal("0.00"),
        total=Decimal("0.00")
    )
    session.add(db_sale)
    session.flush() 

    # 3. Descargar inventario y armar las filas del ticket
    for item in sale_data.items:
        product = resolved_products[item.sku] # Recuperamos el objeto del diccionario
        
        # Descontar stock
        inventory_record = session.exec(
            select(Inventory).where(
                Inventory.product_id == product.id,
                Inventory.location_id == sale_data.location_id
            )
        ).one()
        
        inventory_record.quantity -= item.quantity
        session.add(inventory_record)
        
        # Generar movimiento de salida física (usa el ID interno)
        db_movement = Movement(
            product_id=product.id,
            location_id=sale_data.location_id,
            quantity=item.quantity,
            movement_type=MovementType.OUTPUT,
            movement_subtype=MovementReason.SALE,
            invoice=f"TICKET-{str(db_sale.id)[:8].upper()}",
            observations=f"Venta POS procesada por usuario {current_user_id}",
            user_id=current_user_id
        )
        session.add(db_movement)
        session.flush() 

        # Crear el renglón de la venta
        db_sale_item = SaleItem(
            sale_id=db_sale.id,
            product_id=product.id,
            movement_id=db_movement.id,
            unit_price_at_sale=item.unit_price
        )
        session.add(db_sale_item)
        
        running_subtotal += item.unit_price * item.quantity

    # 4. Impuestos y totales financieros
    iva_rate = Decimal("0.16")
    calculated_iva = running_subtotal * iva_rate
    calculated_total = running_subtotal + calculated_iva

    db_sale.subtotal = running_subtotal
    db_sale.iva = calculated_iva
    db_sale.total = calculated_total
    
    session.add(db_sale)
    session.commit()
    session.refresh(db_sale)
    
    return db_sale