# Boundary Data Attribution

- **Source Repository**: [`geohacker/india`](https://github.com/geohacker/india) (GADM administrative boundary GeoJSON for India States & Districts)
- **Derived Assets in `backend/geo/`**:
  - `india_states_simplified.geojson` (35 state/UT features, Ramer-Douglas-Peucker simplified for fast web rendering)
  - `india_districts_simplified.geojson` (594 district features, Ramer-Douglas-Peucker simplified for fast web rendering)
  - `india_centroids_index.json` (polygon centroids and geographic bounding boxes derived directly from the source GeoJSON)
- **Basemap Tiles**: OpenStreetMap contributors (`© OpenStreetMap contributors`) / CARTO Positron light theme.
