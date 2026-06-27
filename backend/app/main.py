from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.config import settings
from app.api.routes import auth, users, projects, devices, runs, dashboard, artifacts

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Perform database table creation on startup
    from app.core.database import Base, engine
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Mobile Test Intelligence & Validation Platform API",
    version="1.0.0",
    lifespan=lifespan
)

# Set up CORS middleware to allow cross-origin requests from our React app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production if needed
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(projects.router, prefix="/api/projects", tags=["projects"])
app.include_router(devices.router, prefix="/api/devices", tags=["devices"])
app.include_router(runs.router, prefix="/api/runs", tags=["runs"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(artifacts.router, prefix="/api/artifacts", tags=["artifacts"])

@app.get("/")
def read_root():
    return {"message": f"Welcome to {settings.PROJECT_NAME} Backend API!"}
