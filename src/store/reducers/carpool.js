import types from "../types";
import { carpool, defaultCarpoolSearch } from "../initialState";

export default (state = carpool, action) => {
  switch (action.type) {
    case types.SET_CARPOOL_CORRIDORS:
      return {
        ...state,
        corridors: action.data?.corridors || [],
        kaloumRoads: action.data?.kaloumRoads || [],
        corridorsLoaded: true,
      };

    case types.SET_CARPOOL_SEARCH:
      return { ...state, search: { ...state.search, ...action.search } };

    case types.RESET_CARPOOL_SEARCH:
      return { ...state, search: { ...defaultCarpoolSearch }, trips: [] };

    case types.SET_CARPOOL_TRIPS:
      return { ...state, trips: action.trips || [], searched: true };

    case types.SET_CARPOOL_BOOKINGS:
      return { ...state, bookings: action.bookings || [] };

    case types.SET_CARPOOL_LOADING:
      return { ...state, isLoading: action.isLoading };

    default:
      return state;
  }
};
