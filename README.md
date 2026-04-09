# Yelp Restaurant Insights

This project is a CIS 5500 database application built on the Yelp academic dataset. Our goal is to create a restaurant discovery and review analytics website that helps users search for restaurants, explore business information, and better understand customer feedback through structured review data.

## Project Scope

The current proposal focuses on three core entities from the Yelp dataset:

- `Users`
- `Business`
- `Review`

Using these tables, the application will support restaurant search, business detail pages, user profile views, and review-based analytics.

## Main Features

- Search restaurants by name, location, and rating
- View restaurant details such as address, rating, and review count
- Browse reviews associated with each business
- Explore user-level review activity
- Analyze restaurant feedback using review data

## Database Design

Our simplified schema is centered around:

- `Users(user_id, name, review_count, yelping_since, useful, funny, cool, fans, average_stars)`
- `Business(business_id, name, address, city, state, postal_code, latitude, longitude, stars, review_count, is_open)`
- `Review(review_id, user_id, business_id, stars, useful, funny, cool, text, review_date)`


## Tech Stack

- Frontend: React
- Backend: Node.js and Express
- Database: PostgreSQL
- Data preprocessing: Python

## Dataset

We use the Yelp academic dataset as the source of business, user, and review data. The large raw dataset archive is kept locally and is not committed to this repository.

## Repository Notes

- This repository contains project materials, code, and diagrams for the CIS 5500 project.
- The dataset archive file is excluded from Git because it is too large for GitHub.

