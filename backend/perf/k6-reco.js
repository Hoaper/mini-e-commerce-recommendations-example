import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 20,
  duration: '30s',
};

const API = __ENV.API || 'http://localhost:8000';
const USER = __ENV.USER || '000000000000000000000000';

export default function () {
  const res = http.get(`${API}/api/recommendations/user/${USER}`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}


