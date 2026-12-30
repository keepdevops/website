import pytest
from fastapi.testclient import TestClient
from main import app
from unittest.mock import Mock, patch, AsyncMock

client = TestClient(app)

@pytest.fixture
def mock_supabase():
    with patch('auth.service.get_supabase_client') as mock:
        mock_client = Mock()
        mock_client.auth.sign_up = Mock(return_value=Mock(
            user=Mock(id="test-user-123", email="test@example.com")
        ))
        mock_client.auth.sign_in_with_password = Mock(return_value=Mock(
            user=Mock(id="test-user-123", email="test@example.com")
        ))
        mock.return_value = mock_client
        yield mock_client

@pytest.fixture
def mock_db():
    with patch('core.database.Database') as mock:
        db_instance = Mock()
        db_instance.create = AsyncMock(return_value=Mock(data=[{
            "id": "test-user-123",
            "email": "test@example.com",
            "full_name": "Test User"
        }]))
        db_instance.get_by_id = AsyncMock(return_value={
            "id": "test-user-123",
            "email": "test@example.com",
            "full_name": "Test User"
        })
        mock.return_value = db_instance
        yield db_instance

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert "message" in response.json()

@pytest.mark.asyncio
@patch('auth.service.get_supabase_client')
async def test_register_user_stores_full_name(mock_supabase_func):
    from auth.service import AuthService
    from auth.models import UserRegister

    mock_supabase = Mock()
    mock_supabase.auth.sign_up.return_value = Mock(
        user=Mock(id="user-123", email="new@test.com")
    )
    mock_supabase_func.return_value = mock_supabase

    mock_db = Mock()
    mock_db.create = AsyncMock()
    mock_cache = Mock()
    service = AuthService(mock_db, mock_cache)

    result = await service.register_user(UserRegister(
        email="new@test.com",
        password="password123",
        full_name="New User"
    ))

    mock_db.create.assert_awaited_once()
    table, data = mock_db.create.await_args.args
    assert table == "profiles"
    assert data["full_name"] == "New User"
    assert data["email"] == "new@test.com"
    assert result.user["full_name"] == "New User"

@pytest.mark.asyncio
@patch('auth.service.get_supabase_client')
async def test_register_user_defaults_full_name_from_email(mock_supabase_func):
    from auth.service import AuthService
    from auth.models import UserRegister

    mock_supabase = Mock()
    mock_supabase.auth.sign_up.return_value = Mock(
        user=Mock(id="user-456", email="jane.doe@example.com")
    )
    mock_supabase_func.return_value = mock_supabase

    mock_db = Mock()
    mock_db.create = AsyncMock()
    service = AuthService(mock_db, Mock())

    await service.register_user(UserRegister(
        email="jane.doe@example.com",
        password="password123"
    ))

    _, data = mock_db.create.await_args.args
    assert data["full_name"] == "jane.doe"

def test_register_invalid_email():
    response = client.post("/api/auth/register", json={
        "email": "invalid-email",
        "password": "password123",
        "full_name": "Test User"
    })
    assert response.status_code == 422

def test_register_short_password():
    response = client.post("/api/auth/register", json={
        "email": "test@example.com",
        "password": "short",
        "full_name": "Test User"
    })
    assert response.status_code == 422






