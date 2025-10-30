import requests
from fastapi import FastAPI
from dotenv import load_dotenv
import os
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()
LASTFM_API_KEY = os.getenv("LASTFM_API_KEY")
MODERN_ROCK_TAGS = {
    "indie rock",
    "alternative rock",
    "indie",
    "garage rock",
    "post-punk revival",
    "britpop",
    "modern rock",
    "rock"
}

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# specifically for lastfm
def fetch_similar_artists(artist: str):
    url = "https://ws.audioscrobbler.com/2.0/"
    params = {
        "method": "artist.getSimilar",
        "artist": artist,
        "api_key": LASTFM_API_KEY,
        "format": "json",
        "limit": 20,
    }
    response = requests.get(url, params=params)
    return response.json()


def fetch_artist_info(artist: str):
    url = "https://ws.audioscrobbler.com/2.0/"
    params = {
        "method": "artist.getInfo",
        "artist": artist,
        "api_key": LASTFM_API_KEY,
        "format": "json",
    }
    response = requests.get(url, params=params)
    return response.json()


# cleans the json returned from fetch_similar_artists
def simplify_similar(raw_data: dict):
    artists = raw_data.get("similarartists", {}).get("artist", [])
    simplified = []
    for artist in artists:
        name = artist.get("name")
        match = artist.get("match")
        if not name:
            continue
        simplified.append({
            "name": name,
            "match": float(match) if match is not None else None,
        })
    return simplified


def is_modern_rock(info: dict) -> bool:
    artist = info.get("artist", {})
    tags = artist.get("tags", {})
    tags_list = tags.get("tag", [])
    tag_names = {tag.get("name", "").lower() for tag in tags_list}
    return len(tag_names & MODERN_ROCK_TAGS) > 0


def build_graph(artist: str):
    similar_artists = simplify_similar(fetch_similar_artists(artist))
    nodes, edges = [], []
    
    nodes.append({
        "id": artist,
        "name": artist,
        "source": "center"
    })
    
    for similar_artist in similar_artists:
        match_score = similar_artist.get("match")
        similar_artist = similar_artist["name"]
        info = fetch_artist_info(similar_artist)
        
        if is_modern_rock(info):
            nodes.append({
                "id": similar_artist,
                "name": similar_artist,
                "source": "lastfm",
                "match_score": match_score
            })
            
            edges.append({
                "from": artist,
                "to": similar_artist,
                "type": "similar",
                "weight": match_score
            })
            
    return {
        "center": {"id": artist, "name": artist},
        "nodes": nodes,
        "edges": edges
    }



@app.get("/")
def read_root():
    return {"message": "rock graph"}

@app.get("/graph")
def get_graph(artist: str):
    return build_graph(artist)

# test
@app.get("/lastfm-similar")
def lastfm_test(artist: str):
    data = fetch_similar_artists(artist)
    simplified = simplify_similar(data)
    return {"artist": artist, "similar": simplified}
    
# test
@app.get("/lastfm-info")
def lastfm_artist(artist: str):
    return fetch_artist_info(artist)