"""FastAPI router for meal logging, SQLite ledger operations, and community impact projections."""

from typing import Any, Dict

from fastapi import APIRouter, HTTPException, Query, status

from schemas.impact import (
    ImpactSummaryResponse,
    MealLogCreateRequest,
    MealLogCreateResponse,
    MealsListResponse,
)
from services.impact_service import (
    calculate_community_projection,
    delete_logged_meal,
    get_ledger_totals,
    get_logged_meals,
    log_meal_record,
)

router = APIRouter(prefix="/api", tags=["impact"])


@router.post(
    "/meals/log",
    response_model=MealLogCreateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Log a completed solar meal to the environmental ledger",
)
async def log_meal(request: MealLogCreateRequest) -> MealLogCreateResponse:
    """Record a completed solar cooking session, compute biomass savings, and persist to SQLite."""
    meal, totals = log_meal_record(request)
    return MealLogCreateResponse(meal=meal, ledger_totals=totals)


@router.get(
    "/meals",
    response_model=MealsListResponse,
    summary="Retrieve logged solar cooking history",
)
async def list_meals(
    limit: int = Query(default=25, ge=1, le=200, description="Maximum meal records to return"),
) -> MealsListResponse:
    """List recent solar meals in reverse chronological order."""
    meals, count = get_logged_meals(limit=limit)
    return MealsListResponse(meals=meals, count=count)


@router.delete(
    "/meals/{meal_id}",
    summary="Delete a logged meal record",
)
async def remove_meal(meal_id: int) -> Dict[str, Any]:
    """Delete a specific meal record by its ID."""
    deleted = delete_logged_meal(meal_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meal record with ID {meal_id} not found in database",
        )
    return {
        "status": "deleted",
        "meal_id": meal_id,
        "message": f"Successfully deleted meal record #{meal_id}",
    }


@router.get(
    "/impact/summary",
    response_model=ImpactSummaryResponse,
    summary="Get cumulative environmental ledger & community scaling projection",
)
async def get_impact_summary(
    households: int = Query(
        default=100,
        ge=1,
        le=10000,
        description="Target community scale (number of participating solar-cooking households)",
    ),
) -> ImpactSummaryResponse:
    """Retrieve cumulative ledger totals, annualized community projection, and 6-point scaling curve."""
    totals = get_ledger_totals()
    projection, scaling_curve = calculate_community_projection(
        households=households,
        ledger_totals=totals,
    )
    recent_meals, _ = get_logged_meals(limit=10)

    return ImpactSummaryResponse(
        ledger_totals=totals,
        community_projection=projection,
        scaling_curve=scaling_curve,
        recent_meals=recent_meals,
    )
