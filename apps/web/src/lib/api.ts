import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
    'x-tenant-id': '550e8400-e29b-41d4-a716-446655440000',
  },
});