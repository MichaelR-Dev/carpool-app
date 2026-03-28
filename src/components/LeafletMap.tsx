import {JSX, onMount} from 'solid-js';
import L, { Map } from 'leaflet';
import { Geometry } from 'geojson';

const LeafletMap = (): JSX.Element => {

    let geoJSONLayer: L.GeoJSON<any, Geometry> | null = null;
    let map: Map | null = null;

    const InitializeLeafletMap = async (): Promise<void> => {
        const mapElement: HTMLDivElement | null = document.querySelector('#map');
        if(mapElement == null)
                return;

        const userLocation: GeolocationPosition | null = await TryGetGeolocation();
        map = L.map(mapElement, {center: userLocation ? [userLocation.coords.latitude, userLocation.coords.longitude] : [51.505, -0.09], zoom: 15});

        if(map == null)
            throw new Error("Map initialization failed");

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        fetch('/resources/osm_data.geojson')
        .then(res => res.json())
        .then(data => {
            if(map == null)
                return;

            geoJSONLayer = L.geoJSON(data, {
                filter: (feature) => {
                    return feature.properties && feature.properties.name && (!feature.properties.boundary || feature.properties.boundary != 'administrative') && (!feature.properties.type || feature.properties.type.toLowerCase() != 'multipolygon') && (!feature.properties.boundary || feature.properties.boundary.toLowerCase() != 'forest');
                },
                onEachFeature: (feature, layer) => {
                    layer.on('click', (e) => {
                        console.log('Feature clicked:', feature.properties)
                    })
                    layer.bindTooltip(feature.properties.name);
                }
            }).addTo(map);

            map.on('zoomend', HandleMapZoom)
        });

        HandleMapZoom();
    }

    const HandleMapZoom = () => {
        if(geoJSONLayer == null)
            return;

        geoJSONLayer.eachLayer((layer: L.Layer) => {
            if(map == null)
                return;

            if (map.getZoom() < 15) {
                if (layer instanceof L.Marker) layer.remove(); // remove from map
            } else {
                if (layer instanceof L.Marker) layer.addTo(map); // add back to map
            }
        })
    }

    const TryGetGeolocation = (): Promise<GeolocationPosition | null> => {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                console.log("Geolocation is not supported by your browser");
                resolve(null);
            } else {
                console.log("Locating…");
                navigator.geolocation.getCurrentPosition(
                    (position) => resolve(position),
                    (error) => {
                        console.error(error);
                        resolve(null);
                    }
                );
            }
        });
    };

    const OnWindowResize = () => {
        const mapElement: HTMLDivElement | null = document.querySelector('#map');
        if(mapElement == null)
            return;

        mapElement.style.width = `${window.innerWidth}px`;
        mapElement.style.height = `${window.innerHeight}px`;

    }
    
    onMount(() => {
        
        OnWindowResize();
        window.addEventListener('resize', OnWindowResize);
        InitializeLeafletMap();
    })

    
    return(<div id='map'></div>)
}

export default LeafletMap;