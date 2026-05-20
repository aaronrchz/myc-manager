import uuid
from typing import Any
import logging

from fastapi import APIRouter, HTTPException, status, Depends

from app.api.deps import (CurrentUser,
                          CurrentSuperUser,
                          SessionDep,
                          get_current_active_superuser)
from app.models import Location, LocationCreate, LocationUpdate, Message, LocationPublic
from app.crud import (get_locations,
                      get_location,
                      get_user_accesible_locations,
                      create_location,
                      update_location,
                      delete_location,
                      get_public_location,
                      get_specific_user_location_access
                      )

router = APIRouter(prefix="/locations", tags=["locations"])
logger = logging.getLogger(__name__)

@router.get("/", response_model=list[Location])
def read_locatios(
    session: SessionDep,
    _:CurrentSuperUser,
    skip: int=0, limit: int = 100,
    ) -> Any :
    """"
    Retrive all existing locations (super user only)
    """

    try:
        location = get_locations(session=session, skip=skip, limit=limit)
        return location
    except Exception as e:
        logger.error(f'Error while fetching locations: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.get("/{id}", response_model=LocationPublic)
def read_public_location(
    session: SessionDep,
    current_user: CurrentUser,
    id: uuid.UUID
):
    """
        Retrive pulic location data
    """
    if (current_user.is_superuser or
        (get_specific_user_location_access(session=session, user_id=current_user.id, location_id=id) is not None)):
        try:
            public_location = get_public_location(session=session, id=id)
        except Exception as e:
            logger.error(f'Error while fetching own locations: {e}')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
        if public_location is not None:
            return public_location
        else:
            logger.info(f'Requested location {id} was not found')
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This user has not enough access to this location")


@router.get("/allowed/me", response_model=list[Location])
def read_accsesible_locations(
    session: SessionDep,
    current_user: CurrentUser)->Any:
    """
    Retrive accesible location by the user
    """
    try:
        if current_user.is_superuser:
            locations = get_locations(session=session)
        else:
            locations = get_user_accesible_locations(session=session, user_id=current_user.id)
        return locations
    except Exception as e:
        logger.error(f'Error while fetching own locations: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.post("/create", response_model=Location)
def create_location_endpoint(
    session:SessionDep,
    location_in: LocationCreate,
    current_user: CurrentSuperUser,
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
    _ : CurrentSuperUser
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
    c_: CurrentSuperUser,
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
    


    

