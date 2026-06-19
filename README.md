# Farmer Land Registry

A full-stack web application for registering and managing farmers with geospatial data using MongoDB, Express, and Leaflet.

## Features

- **Register Farmers** with name, crop type, plot size, and GPS coordinates
- **Interactive Map** using Leaflet showing all registered farmers
- **Geospatial Queries** - Find farmers within a radius
- **Full CRUD Operations** - Create, Read, Update, Delete farmers
- **MongoDB Atlas** integration with 2dsphere geospatial indexing
- **Responsive UI** that works on desktop and mobile

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB Atlas (with GeoJSON support)
- **Frontend**: HTML5, CSS3, JavaScript
- **Mapping**: Leaflet.js, OpenStreetMap tiles
- **API**: RESTful API with JSON responses

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)
- MongoDB Atlas account (or local MongoDB)

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/fenzamaria604/Farmer-Land-Registry.git
   cd Farmer-Land-Registry