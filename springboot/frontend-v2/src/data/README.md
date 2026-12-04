# india-locations.json

All 36 states and union territories, their districts, and every pincode in each district:

```json
{ "Maharashtra": { "Pune": ["410501", "411001", "..."] } }
```

Used by the address dropdowns on the registration form (`components/LocationFields.jsx`). The form calls the district
level "City / district", because the postal data is organised by district.

- Source: https://github.com/bilal-webdev/india-postal-pincode-dataset (MIT licence), built from India Post and
  Local Government Directory (LGD) open data. 18,839 pincodes in 752 districts.
- Changes made: names converted from CAPITALS to Title Case, rows without a state or district removed, pincodes
  grouped and sorted.
- To refresh: download `csv/india-postal-lgd-mapping.csv` from the repository above and regroup it by state ->
  district -> pincodes in the same shape.
