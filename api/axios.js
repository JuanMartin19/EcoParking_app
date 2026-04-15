import axios from 'axios';

const BASE_URL = 'http://192.168.8.103:4000/ecoparking'; 

export const api = axios.create({
baseURL: BASE_URL,
headers: {
    'Content-Type': 'application/json',
},
});

export const axiosPrivate = axios.create({
baseURL: BASE_URL,
headers: {
    'Content-Type': 'application/json',
},
});