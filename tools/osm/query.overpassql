[out:json][timeout:120];
(
  way["highway"](47.5535,7.5825,47.5630,7.5980);
  way["building"](47.5535,7.5825,47.5630,7.5980);
  way["leisure"~"park|garden|playground"](47.5535,7.5825,47.5630,7.5980);
  way["landuse"~"grass|park|forest"](47.5535,7.5825,47.5630,7.5980);
  way["natural"~"water|wood|tree_row"](47.5535,7.5825,47.5630,7.5980);
  way["waterway"="riverbank"](47.5535,7.5825,47.5630,7.5980);
  relation["natural"="water"](47.5535,7.5825,47.5630,7.5980);
  node["natural"="tree"](47.5535,7.5825,47.5630,7.5980);
);
out body;
>;
out skel qt;
