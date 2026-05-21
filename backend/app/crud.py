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
                        )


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

    sku = session.exec(statement)

    return sku