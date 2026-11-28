import http from "../http-common";
import RouteLogRecord from "../components/RouteLog/model/RouteLogRecord";

const getAll = () => {
    return http.get<Array<RouteLogRecord>>(`/routes`);
};


const RouteLogService = {
    getAll
};

export default RouteLogService;
