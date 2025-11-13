import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 50,
  duration: '30s',
};

const API = __ENV.API || 'http://localhost:8000';
const USER = __ENV.USER || '6909db1e46fb7892c07f8962';
const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTA5ZGIxZTQ2ZmI3ODkyYzA3Zjg5NjIiLCJleHAiOjE3NjIzNTUwODJ9.7Va1SkGV6WQWiHtIsMW0f3wClx5FBdXAZq-UIXSx7C8" ;

export default function () {
  const res = http.get(`${API}/api/recommendations/user/${USER}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}


