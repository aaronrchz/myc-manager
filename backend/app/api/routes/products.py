import uuid
from typing import Any
import logging

from fastapi import APIRouter, HTTPException, status, Depends

from app.api.deps import (CurrentUser,
                          CurrentSuperUser,
                          SessionDep,
                          check_permissions)

from app.models import Product, ProductCreate, ProductUpdate, Message, ProductPublic
from app.crud import (fetch_products,
                      fetch_public_product_data,
                      fetch_single_product_public_data,
                      fetch_product,
                      create_product,
                      fetch_last_generated_product_sku,
                      update_product, delete_product)
from app.utils import generate_product_sku

router = APIRouter(prefix="/products", tags=["products"])
logger = logging.getLogger(__name__)

@router.get(path="/", response_model=list[Product])
def read_product_list(sesssion: SessionDep,
                      current_user: CurrentUser,
                      skip: int = 0, 
                      limit: int = 100) -> Any:
    """
        Reads All the products
    """

    if current_user.is_superuser or check_permissions("Administrar Catalogos") is not None:
        try:    
            db_products= fetch_products(session=sesssion,
                           skip=skip,
                           limit=limit)
        except Exception as e:
            logger.error(f'error while fetching products: {e}')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
        return db_products
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)

@router.get(path="/public", response_model=list[ProductPublic])
def read_public_product_list(session:SessionDep,
                            _: CurrentUser,
                            skip: int = 0, 
                            limit: int = 100) -> Any:
    """
    Read all the product catalog
    """
    
    try:
        db_products = fetch_public_product_data(session=session,
                                                skip=skip,
                                                limit=limit)
        return db_products
    except Exception as e:
        logger.error(f'Error while fetching products public catalog: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.get(path="/public/single", response_model=ProductPublic)
def read_single_public_product_data(sesssion: SessionDep,
                                    _: CurrentUser,
                                    id: uuid.UUID | None = None,
                                    sku: str | None = None,
                                    barcode: str | None = None) -> Any:
    """
    fetch single public product data, by id, sku or barcaode
    """
    try:
        db_product = fetch_single_product_public_data(session=sesssion, id=id, sku=sku, barcode=barcode)

        if db_product is None:
            logger.info(f'request for product: id:{id}, sku:{sku}, barcode {barcode} returned Null ')
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
        else:
            return db_product
    except Exception as e:
        logger.error(f'Error while fetching product public data: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
        

@router.get(path="/single", response_model=Product)
def read_single_public_product_data(sesssion: SessionDep,
                                    _: CurrentUser,
                                    id: uuid.UUID | None = None,
                                    sku: str | None = None,
                                    barcode: str | None = None) -> Any:
    """
    fetch single product for administration by id, sku or barcode
    """
    try:
        db_product = fetch_product(session=sesssion, id=id, sku=sku, barcode=barcode)

        if db_product is None:
            logger.info(f'request for product: id:{id}, sku:{sku}, barcode {barcode} returned Null ')
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
        else:
            return db_product
    except Exception as e:
        logger.error(f'Error while fetching product public data: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
@router.post(path="/create", response_model=Product)
def register_single_product(session: SessionDep,
                            current_user: CurrentUser,
                            product_in: ProductCreate) -> Any:
    """
    Register a single product, if sku not provided, it will be auto generated with the next format: PROD-00000
    """

    if current_user.is_superuser or check_permissions("Administrar Catalogos") is not None:
        
        try:
            product_data = product_in.model_dump()
            
            if not product_data.get("sku"):

                product_data["sku"] = generate_product_sku(fetch_last_generated_product_sku(session=session))

            new_product_in = ProductCreate.model_validate(product_data)

            product = create_product(session=session,product_in=new_product_in, created_by=current_user.id)
            return product
        except Exception as e:
            logger.error(f'Error while creating product: {e}')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
    
@router.post(path="/create/batch", response_model=list[Product])
def register_batch_products(session: SessionDep,
                            current_user: CurrentUser,
                            products_in: list[ProductCreate]) -> Any:
    """
    Register a batch of products:
    if product has no sku then it will be autogenerated: PROD-00000
    if first_fail is true then the registration will stop and the operation will be canceled else the endpoint will return object BadProducts
    """

    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED)


@router.patch("/{id}")
def update_product_catalog(session:SessionDep,
                            product_in: ProductUpdate,
                            current_user : CurrentUser,
                            id: uuid.UUID ) -> Message:
    """
     Update Exisiting product
    """
    if not current_user.is_superuser and check_permissions("Administrar Catalogos") is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)

    try:
        old_product = fetch_product(session=session, id=id)
    except Exception as e:
        logger.error(f'Error while fetching product: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    if old_product is None:
        logger.info(f'Requested product was not found')
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    else:
        try:
            location = update_product(session=session,product_db=old_product, product_in= product_in)
            return location
        except Exception as e:
            logger.error(f'Error while Updating location: {e}')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
@router.delete("/{id}", response_model=None)
def delete_product_catalog(session:SessionDep,
                            current_user : CurrentUser,
                            id: uuid.UUID ) -> Any:
    
    if not current_user.is_superuser and check_permissions("Administrar Catalogos") is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
    try:
        product  = fetch_product(session=session, id=id)
    except Exception as e:
        logger.error(f'Error whike fetching location: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

    if product is None:
        logger.info(f'Requested location {id} was not found')
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    else: 
        delete_product(session=session,db_product=product)
        return Message(message=f'Location "{product.name}" was deleted')
    
