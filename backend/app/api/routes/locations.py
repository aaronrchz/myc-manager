import uuid
from typing import Any

from fastapi import APIRouter, HTTPException, status
from sqlmodel import col, func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Location, LocationCreate, LocationUpdate
from app.crud import (get_locations,
                      get_user_accesible_locations,
                      )

router = APIRouter(prefix="/locations", tags=["locations"])

@router.get("/", response_model=list[Location])
def read_locatios(
    session: SessionDep,
    current_user: CurrentUser,
    skip: int=0, limit = 100) -> Any :
    """"
    Retrive all existing locations (super user only)
    """
    if not current_user.is_superuser:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                             detail="User has no privileges")
    else: 
        try:
            location = get_locations(session, skip, limit)
            return location
        except Exception as e:
            print(e) # TODO implement a proper Logger
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                                detail="Internal Server Error")

@router.get("/me", response_model=list[Location])
def red_accsesible_locations(
    session: SessionDep,
    current_user: CurrentUser)->Any:
    """
    Retrive accesible location by the user
    """
    try:
        locations = get_user_accesible_locations(session, current_user.id)
        return locations
    except Exception as e:
        print(e) # TODO Implement a proper logger
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")

