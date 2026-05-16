import uuid
from typing import Any
import logging

from fastapi import APIRouter, HTTPException, status, Depends

from app.api.deps import (CurrentUser,
                          SessionDep,
                          get_current_active_superuser)
from app.models import (Message,
                        UserLocationAccess,
                        UserLocationAccessCreate,)
from app.crud import (get_user_location_access,
                      create_user_location_access,
                      delete_user_access_location,
                      get_specific_user_location_access
                      )

router = APIRouter(prefix="/location_access", tags=["locations access"])
logger = logging.getLogger(__name__)

@router.get(path="/", response_model=list[UserLocationAccess])
def fetch_all_user_access_locations(
    session: SessionDep,
    skip: int = 0,
    limit: int = 100,
    _: CurrentUser = Depends(get_current_active_superuser)
) -> Any:
    """
     Fetch all users location access 
    """
    
    try:
        access = get_user_location_access(session=session, skip=skip, limit=limit)
        return access
    except Exception as e:
        logger.error(f'Error while getting list of user location access')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

@router.post(path="/" , response_model=UserLocationAccess)
def give_user_location_access(
    session: SessionDep,
    user_location_access_in: UserLocationAccessCreate,
    current_user: CurrentUser = Depends(get_current_active_superuser)
) -> Any: 
    """
    Give a user location access
    """

    try: 
        access = create_user_location_access(session=session,
                                             access_in=user_location_access_in,
                                             assigned_by=current_user.id )
        return access
    except Exception as e:
        logger.error(f'Error while assiging location access: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
@router.delete(path="/user/{user_id}/location/{location_id}")
def revoke_user_location_access(
    session: SessionDep,
    user_id: uuid.UUID,
    location_id: uuid.UUID,
    _: CurrentUser = Depends(get_current_active_superuser)
) -> Any:
    """
    Revoke user access location
    """


    try:
        access = get_specific_user_location_access(session=session,
                                                   user_id=user_id,
                                                   location_id=location_id)
    except Exception as e:
        logger.error(f'Error while fetching single access: {e}')
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    if access is None:
        logger.info(f'Access to Location {location_id} for user {user_id} not found')
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    else:
        try:
            delete_user_access_location(session=session, db_accsess=access)
            return Message(message= f'Access to location {location_id} was revoked for user {user_id}')
        except Exception as e:
            logger.error(f'Error while revoking user location access')
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)