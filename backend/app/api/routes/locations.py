import uuid
from typing import Any
import logging

from fastapi import APIRouter, HTTPException, status, Depends

from app.api.deps import (CurrentUser,
                          SessionDep,
                          get_current_active_superuser)
from app.models import Location, LocationCreate, LocationUpdate, Message
from app.crud import (get_locations,
                      get_location,
                      get_user_accesible_locations,
                      create_location,
                      update_location,
                      delete_location,
                      )

router = APIRouter(prefix="/locations", tags=["locations"])
logger = logging.getLogger(__name__)

@router.get("/", response_model=list[Location])
def read_locatios(
    session: SessionDep,
    skip: int=0, limit = 100,
    _: CurrentUser = Depends(get_current_active_superuser)) -> Any :
    """"
    Retrive all existing locations (super user only)
    """

    try:
        location = get_locations(session, skip, limit)
        return location
    except Exception as e:
        logger.error(f'Error while fetching locations: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.get("/me", response_model=list[Location])
def read_accsesible_locations(
    session: SessionDep,
    current_user: CurrentUser)->Any:
    """
    Retrive accesible location by the user
    """
    try:
        locations = get_user_accesible_locations(session, current_user.id)
        return locations
    except Exception as e:
        logger.error(f'Error while fetching own locations: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.post("/create", response_model=Location)
def create_location_endpoint(
    session:SessionDep,
    location_in: LocationCreate,
    current_user: CurrentUser = Depends(get_current_active_superuser),
    ) -> Any:
    """
    Create New Location
    """
    
    try:
        
        location = create_location(session=session, location_in=location_in, created_by=current_user.id)
        return location
    except Exception as e:
        logger.error(f'Error while creating location: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
@router.patch("/{id}", response_model=Location)
def update_location_endpoint(
    session:SessionDep,
    location_in: LocationUpdate,
    id:uuid.UUID,
    _: CurrentUser = Depends(get_current_active_superuser)
) -> Any:
    """
    Update Existing Location
    """
    try:
        old_location = get_location(session=session, id=id)
    except Exception as e:
        logger.error(f'Error while fetching location: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    if old_location is None:
        logger.info(f'Requested location {id} was not found')
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    else:
        try:
            location = update_location(session=session, db_location=old_location, location_in=location_in)
            return location
        except Exception as e:
            logger.error(f'Error while Updating location: {e}')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
@router.delete("/{id}")
def delete_location_endpoint(
    session:SessionDep,
    id: uuid.UUID,
    _: CurrentUser = Depends(get_current_active_superuser),
    ) -> Message:
    """
    Deletes a Location
    """
    try:
        location  = get_location(session=session, id=id)
    except Exception as e:
        logger.error(f'Error whike fetching location: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

    if location is None:
        logger.info(f'Requested location {id} was not found')
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    else: 
        delete_location(session=session,db_location=location)
        return Message(message=f'Location "{location.name}" was deleted')
    


    

