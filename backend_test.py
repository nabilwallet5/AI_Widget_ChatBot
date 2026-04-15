#!/usr/bin/env python3
"""
Backend API Testing for AI Chatbot Installer Utility
Tests the actual endpoints implemented in server.py
"""

import requests
import sys
import json
import uuid
import io
from datetime import datetime
from typing import Dict, Any, Optional

class ChatbotInstallerTester:
    def __init__(self, base_url: str = "https://chatbot-install-hub.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        
        # Test tracking
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
        # Test data
        self.product_key = "CHATBOT-PRO-2026"
        self.admin_password = "admin123"
        self.conversation_id = None
        self.widget_key = None

    def log(self, message: str, level: str = "INFO"):
        """Log test messages with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, headers: Optional[Dict] = None, files: Optional[Dict] = None) -> tuple[bool, Dict]:
        """Run a single API test with comprehensive error handling"""
        url = f"{self.api_url}/{endpoint.lstrip('/')}"
        test_headers = self.session.headers.copy()
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"🔍 Testing {name} - {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                if files:
                    # For file uploads, don't use JSON content-type
                    test_headers.pop('Content-Type', None)
                    response = self.session.post(url, files=files, headers=test_headers)
                else:
                    response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {"message": "Success (no JSON response)"}
            else:
                self.log(f"❌ FAILED - Expected {expected_status}, got {response.status_code}")
                self.log(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "test": name,
                    "endpoint": endpoint,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                try:
                    return False, response.json()
                except:
                    return False, {"error": response.text}

        except Exception as e:
            self.log(f"❌ FAILED - Exception: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "endpoint": endpoint,
                "error": str(e)
            })
            return False, {"error": str(e)}

    def test_activation_flow(self) -> bool:
        """Test product activation flow"""
        self.log("🔑 Testing Product Activation Flow")
        
        # Test activation status (should be false initially)
        success, response = self.run_test(
            "Get Activation Status (Initial)",
            "GET",
            "/activation-status",
            200
        )
        
        if success:
            self.log(f"✅ Initial activation status: {response.get('activated', False)}")
        else:
            self.log("❌ Failed to get initial activation status")
            return False

        # Test product activation with valid key
        success, response = self.run_test(
            "Product Activation",
            "POST",
            "/activate",
            200,
            {"product_key": self.product_key}
        )
        
        if success and response.get("activated"):
            self.log("✅ Product activation successful")
        else:
            self.log("❌ Product activation failed")
            return False

        # Test activation status after activation
        success, response = self.run_test(
            "Get Activation Status (After Activation)",
            "GET",
            "/activation-status",
            200
        )
        
        if success and response.get("activated"):
            self.log("✅ Activation status confirmed")
            return True
        else:
            self.log("❌ Activation status not updated")
            return False

    def test_admin_flow(self) -> bool:
        """Test admin password setup and login"""
        self.log("👤 Testing Admin Flow")
        
        # Set admin password
        success, response = self.run_test(
            "Set Admin Password",
            "POST",
            "/admin/set-password",
            200,
            {"password": self.admin_password}
        )
        
        if success:
            self.log("✅ Admin password set successfully")
        else:
            self.log("❌ Failed to set admin password")
            return False

        # Test admin login
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "/admin/login",
            200,
            {"password": self.admin_password}
        )
        
        if success and response.get("authenticated"):
            self.log("✅ Admin login successful")
            return True
        else:
            self.log("❌ Admin login failed")
            return False

    def test_setup_config(self) -> bool:
        """Test setup configuration save and load"""
        self.log("⚙️ Testing Setup Configuration")
        
        # Test initial load (should return defaults)
        success, response = self.run_test(
            "Load Setup Config (Initial)",
            "GET",
            "/setup/load",
            200
        )
        
        if success:
            self.log(f"✅ Initial config loaded, setup_step: {response.get('setup_step', 1)}")
        else:
            self.log("❌ Failed to load initial config")
            return False

        # Test saving configuration
        config_data = {
            "bot_name": "Test Chatbot",
            "icon_text": "TC",
            "welcome_message": "Welcome to our test chatbot!",
            "runtime_url": "http://localhost:3000",
            "bind_host": "0.0.0.0",
            "bind_port": "8001",
            "allowed_domains": ["localhost:3000", "127.0.0.1:3000"],
            "ai_provider": "placeholder",
            "ai_model": "",
            "custom_api_key": "",
            "accent_color": "#14746F",
            "theme": "light",
            "widget_position": "bottom-right",
            "launcher_label": "Open assistant",
            "avatar_mode": "initials",
            "teaser_enabled": True,
            "teaser_text": "Please ask me",
            "border_radius": 24,
            "faqs": [
                {"question": "What is this?", "answer": "This is a test chatbot."},
                {"question": "How does it work?", "answer": "It uses AI to answer questions."}
            ],
            "website_url": "https://example.com",
            "setup_step": 8,
            "setup_completed": True
        }
        
        success, response = self.run_test(
            "Save Setup Config",
            "POST",
            "/setup/save",
            200,
            config_data
        )
        
        if success and response.get("widget_key"):
            self.widget_key = response["widget_key"]
            self.log(f"✅ Config saved successfully, widget_key: {self.widget_key}")
        else:
            self.log("❌ Failed to save config")
            return False

        # Test loading saved configuration
        success, response = self.run_test(
            "Load Setup Config (After Save)",
            "GET",
            "/setup/load",
            200
        )
        
        if success and response.get("bot_name") == "Test Chatbot":
            self.log("✅ Saved config loaded successfully")
            return True
        else:
            self.log("❌ Failed to load saved config")
            return False

    def test_chat_functionality(self) -> bool:
        """Test chat and AI response functionality"""
        self.log("💬 Testing Chat Functionality")
        
        # Send first chat message
        success, response = self.run_test(
            "Send Chat Message",
            "POST",
            "/chat",
            200,
            {
                "message": "Hello, can you help me with installation?",
                "conversation_id": None,
                "visitor_id": str(uuid.uuid4())
            }
        )
        
        if success and "ai_message" in response:
            self.conversation_id = response.get("conversation_id")
            self.log(f"✅ Chat message sent, got AI response")
            self.log(f"   AI Response: {response['ai_message']['content'][:100]}...")
        else:
            self.log("❌ Chat message failed")
            return False

        # Test FAQ matching
        success, response = self.run_test(
            "Send FAQ Question",
            "POST",
            "/chat",
            200,
            {
                "message": "What is this?",
                "conversation_id": self.conversation_id,
                "visitor_id": str(uuid.uuid4())
            }
        )
        
        if success and "ai_message" in response:
            ai_response = response['ai_message']['content']
            self.log(f"✅ FAQ question processed")
            self.log(f"   AI Response: {ai_response[:100]}...")
        else:
            self.log("❌ FAQ question failed")
            return False

        # Test conversation retrieval
        success, response = self.run_test(
            "Get Conversations",
            "GET",
            "/conversations",
            200
        )
        
        if success and isinstance(response, list):
            self.log(f"✅ Retrieved {len(response)} conversations")
        else:
            self.log("❌ Failed to get conversations")
            return False

        # Test message retrieval
        if self.conversation_id:
            success, response = self.run_test(
                "Get Messages",
                "GET",
                f"/messages/{self.conversation_id}",
                200
            )
            
            if success and isinstance(response, list):
                self.log(f"✅ Retrieved {len(response)} messages")
                return True
            else:
                self.log("❌ Failed to get messages")
                return False
        
        return True

    def test_file_upload(self) -> bool:
        """Test file upload functionality"""
        self.log("📁 Testing File Upload")
        
        # Create a test text file
        test_content = "This is a test document for the chatbot system. It contains information about installation and setup procedures."
        
        try:
            # Test file upload using requests directly
            url = f"{self.api_url}/upload"
            files = {'file': ('test_document.txt', test_content, 'text/plain')}
            
            self.tests_run += 1
            self.log("🔍 Testing Upload Text File - POST /upload")
            
            response = requests.post(url, files=files)
            
            if response.status_code == 200:
                self.tests_passed += 1
                self.log("✅ PASSED - Status: 200")
                response_data = response.json()
                file_id = response_data.get("id")
                self.log(f"✅ File uploaded successfully, ID: {file_id}")
                self.log(f"   Text extracted: {len(response_data.get('text_content', ''))} characters")
            else:
                self.log(f"❌ FAILED - Expected 200, got {response.status_code}")
                self.log(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "test": "Upload Text File",
                    "endpoint": "/upload",
                    "expected": 200,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False
            # Test file listing
            success, response = self.run_test(
                "Get Uploaded Files",
                "GET",
                "/files",
                200
            )
            
            if success and isinstance(response, list) and len(response) > 0:
                self.log(f"✅ Retrieved {len(response)} uploaded files")
                return True
            else:
                self.log("❌ Failed to get uploaded files")
                return False
                
        except Exception as e:
            self.log(f"❌ File upload exception: {str(e)}")
            return False

    def test_health_check(self) -> bool:
        """Test health check endpoint"""
        self.log("🏥 Testing Health Check")
        
        success, response = self.run_test(
            "Health Check",
            "GET",
            "/health",
            200
        )
        
        if success and isinstance(response, dict):
            health_checks = list(response.keys())
            self.log(f"✅ Health check completed with {len(health_checks)} checks")
            for check, status in response.items():
                status_emoji = "✅" if status.get("status") == "ok" else "⚠️"
                self.log(f"   {status_emoji} {check}: {status.get('status', 'unknown')}")
            return True
        else:
            self.log("❌ Health check failed")
            return False

    def test_widget_endpoints(self) -> bool:
        """Test public widget endpoints"""
        if not self.widget_key:
            self.log("❌ No widget key available for widget testing")
            return False
            
        self.log("🔧 Testing Widget Endpoints")
        
        # Test widget config endpoint (public, no auth needed)
        success, response = self.run_test(
            "Get Widget Config",
            "GET",
            f"/widget/config/{self.widget_key}",
            200
        )
        
        if success and response.get("bot_name"):
            self.log("✅ Widget config retrieved successfully")
        else:
            self.log("❌ Widget config retrieval failed")
            return False

        # Test widget chat endpoint
        success, response = self.run_test(
            "Widget Chat",
            "POST",
            f"/widget/chat/{self.widget_key}",
            200,
            {
                "message": "Hello from widget!",
                "conversation_id": None,
                "visitor_id": str(uuid.uuid4())
            }
        )
        
        if success and "ai_message" in response:
            self.log("✅ Widget chat working successfully")
            return True
        else:
            self.log("❌ Widget chat failed")
            return False

    def test_export_functionality(self) -> bool:
        """Test chat export functionality"""
        if not self.conversation_id:
            self.log("❌ No conversation ID available for export testing")
            return False
            
        self.log("📤 Testing Export Functionality")
        
        # Test JSON export
        success, response = self.run_test(
            "Export Chat (JSON)",
            "POST",
            "/export/conversation",
            200,
            {
                "conversation_id": self.conversation_id,
                "format": "json"
            }
        )
        
        if success:
            self.log("✅ JSON export successful")
        else:
            self.log("❌ JSON export failed")
            return False

        # Test TXT export
        success, response = self.run_test(
            "Export Chat (TXT)",
            "POST",
            "/export/conversation",
            200,
            {
                "conversation_id": self.conversation_id,
                "format": "txt"
            }
        )
        
        if success:
            self.log("✅ TXT export successful")
        else:
            self.log("❌ TXT export failed")
            return False

        # Test CSV export
        success, response = self.run_test(
            "Export Chat (CSV)",
            "POST",
            "/export/conversation",
            200,
            {
                "conversation_id": self.conversation_id,
                "format": "csv"
            }
        )
        
        if success:
            self.log("✅ CSV export successful")
            return True
        else:
            self.log("❌ CSV export failed")
            return False

    def test_widget_js_endpoints(self) -> bool:
        """Test Widget.js embeddable script endpoints"""
        self.log("📜 Testing Widget.js Endpoints")
        
        # Test /api/widget.js endpoint
        try:
            url = f"{self.api_url}/widget.js"
            self.tests_run += 1
            self.log("🔍 Testing Widget.js API Endpoint - GET /api/widget.js")
            
            response = requests.get(url)
            
            if response.status_code == 200:
                self.tests_passed += 1
                self.log("✅ PASSED - Status: 200")
                
                # Check if response contains JavaScript
                content = response.text
                if "function" in content and "ChatbotWidget" in content:
                    self.log("✅ Widget.js contains valid JavaScript with ChatbotWidget")
                else:
                    self.log("⚠️ Widget.js content may be incomplete")
                    
                # Check content type
                content_type = response.headers.get('content-type', '')
                if 'javascript' in content_type:
                    self.log("✅ Correct content-type: application/javascript")
                else:
                    self.log(f"⚠️ Content-type: {content_type}")
                    
            else:
                self.log(f"❌ FAILED - Expected 200, got {response.status_code}")
                self.failed_tests.append({
                    "test": "Widget.js API Endpoint",
                    "endpoint": "/api/widget.js",
                    "expected": 200,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False
                
        except Exception as e:
            self.log(f"❌ Widget.js API endpoint exception: {str(e)}")
            return False

        # Test root /widget.js endpoint
        try:
            url = f"{self.base_url}/widget.js"
            self.tests_run += 1
            self.log("🔍 Testing Widget.js Root Endpoint - GET /widget.js")
            
            response = requests.get(url)
            
            if response.status_code == 200:
                self.tests_passed += 1
                self.log("✅ PASSED - Status: 200")
                
                # Check if response contains JavaScript
                content = response.text
                if "function" in content and "ChatbotWidget" in content:
                    self.log("✅ Root widget.js contains valid JavaScript")
                else:
                    self.log("⚠️ Root widget.js content may be incomplete")
                    
            else:
                self.log(f"❌ FAILED - Expected 200, got {response.status_code}")
                self.failed_tests.append({
                    "test": "Widget.js Root Endpoint",
                    "endpoint": "/widget.js",
                    "expected": 200,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False
                
        except Exception as e:
            self.log(f"❌ Widget.js root endpoint exception: {str(e)}")
            return False

        return True

    def test_website_crawling(self) -> bool:
        """Test website URL crawling functionality"""
        self.log("🕷️ Testing Website Crawling")
        
        # Test crawling a simple website
        success, response = self.run_test(
            "Crawl Website URL",
            "POST",
            "/crawl",
            200,
            {"url": "https://example.com"}
        )
        
        if success:
            # Check response structure
            if "url" in response and "text_length" in response and "preview" in response:
                self.log(f"✅ Website crawled successfully")
                self.log(f"   URL: {response['url']}")
                self.log(f"   Text length: {response['text_length']} characters")
                self.log(f"   Preview: {response['preview'][:100]}...")
                return True
            else:
                self.log("❌ Crawl response missing required fields")
                return False
        else:
            self.log("❌ Website crawling failed")
            return False

    def test_ollama_integration_setup(self) -> bool:
        """Test Ollama integration setup (configuration only)"""
        self.log("🤖 Testing Ollama Integration Setup")
        
        # Test saving config with Ollama provider
        ollama_config = {
            "bot_name": "Ollama Test Bot",
            "ai_provider": "ollama",
            "ai_model": "phi3.5",
            "custom_api_endpoint": "http://10.10.10.24:11434",
            "setup_completed": True
        }
        
        success, response = self.run_test(
            "Save Ollama Config",
            "POST",
            "/setup/save",
            200,
            ollama_config
        )
        
        if success and response.get("ai_provider") == "ollama":
            self.log("✅ Ollama configuration saved successfully")
            self.log(f"   Endpoint: {response.get('custom_api_endpoint')}")
            self.log(f"   Model: {response.get('ai_model')}")
            return True
        else:
            self.log("❌ Ollama configuration save failed")
            return False

    def test_chat_with_website_context(self) -> bool:
        """Test chat functionality with website URL configured"""
        self.log("🌐 Testing Chat with Website Context")
        
        # First ensure we have a config with website URL
        config_with_website = {
            "bot_name": "Website Context Bot",
            "ai_provider": "placeholder",  # Use placeholder to avoid external API calls
            "website_url": "https://example.com",
            "setup_completed": True
        }
        
        success, response = self.run_test(
            "Save Config with Website URL",
            "POST",
            "/setup/save",
            200,
            config_with_website
        )
        
        if not success:
            self.log("❌ Failed to save config with website URL")
            return False

        # Test chat that should include website context
        success, response = self.run_test(
            "Chat with Website Context",
            "POST",
            "/chat",
            200,
            {
                "message": "What information do you have about this website?",
                "conversation_id": None,
                "visitor_id": str(uuid.uuid4())
            }
        )
        
        if success and "ai_message" in response:
            ai_response = response['ai_message']['content']
            self.log("✅ Chat with website context successful")
            self.log(f"   AI Response: {ai_response[:150]}...")
            
            # Check if response mentions website content (for placeholder mode)
            if "example.com" in ai_response.lower() or "website" in ai_response.lower():
                self.log("✅ Response appears to reference website content")
            else:
                self.log("⚠️ Response may not include website context")
            
            return True
        else:
            self.log("❌ Chat with website context failed")
            return False

    def test_wordpress_plugin_generation(self) -> bool:
        """Test WordPress plugin .zip file generation"""
        self.log("🔌 Testing WordPress Plugin Generation")
        
        # Ensure we have a valid config first
        if not self.widget_key:
            self.log("❌ No widget key available for WordPress plugin generation")
            return False
        
        # Test WordPress plugin download endpoint
        try:
            url = f"{self.api_url}/wordpress-plugin"
            self.tests_run += 1
            self.log("🔍 Testing WordPress Plugin Download - GET /api/wordpress-plugin")
            
            response = requests.get(url)
            
            if response.status_code == 200:
                self.tests_passed += 1
                self.log("✅ PASSED - Status: 200")
                
                # Check content type
                content_type = response.headers.get('content-type', '')
                if 'zip' in content_type or 'application/zip' in content_type:
                    self.log("✅ Correct content-type: application/zip")
                else:
                    self.log(f"⚠️ Content-type: {content_type}")
                
                # Check content disposition header
                content_disposition = response.headers.get('content-disposition', '')
                if 'attachment' in content_disposition and '.zip' in content_disposition:
                    self.log("✅ Correct content-disposition header with .zip filename")
                else:
                    self.log(f"⚠️ Content-disposition: {content_disposition}")
                
                # Check file size (should be reasonable for a zip file)
                content_length = len(response.content)
                if content_length > 100:  # At least 100 bytes for a valid zip
                    self.log(f"✅ Valid zip file size: {content_length} bytes")
                else:
                    self.log(f"⚠️ Zip file may be too small: {content_length} bytes")
                
                # Try to verify it's a valid zip file
                try:
                    import zipfile
                    zip_buffer = io.BytesIO(response.content)
                    with zipfile.ZipFile(zip_buffer, 'r') as zf:
                        file_list = zf.namelist()
                        self.log(f"✅ Valid zip file with {len(file_list)} files:")
                        for filename in file_list:
                            self.log(f"   - {filename}")
                        
                        # Check for expected files
                        php_files = [f for f in file_list if f.endswith('.php')]
                        readme_files = [f for f in file_list if 'readme' in f.lower()]
                        
                        if php_files:
                            self.log("✅ Contains PHP plugin file(s)")
                        else:
                            self.log("⚠️ No PHP files found in zip")
                        
                        if readme_files:
                            self.log("✅ Contains readme file(s)")
                        else:
                            self.log("⚠️ No readme files found in zip")
                        
                except Exception as e:
                    self.log(f"⚠️ Could not verify zip contents: {str(e)}")
                
                return True
                
            else:
                self.log(f"❌ FAILED - Expected 200, got {response.status_code}")
                self.log(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "test": "WordPress Plugin Download",
                    "endpoint": "/api/wordpress-plugin",
                    "expected": 200,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False
                
        except Exception as e:
            self.log(f"❌ WordPress plugin generation exception: {str(e)}")
            return False

    def test_mariadb_connection_testing(self) -> bool:
        """Test MariaDB/MySQL external database connection testing"""
        self.log("🗄️ Testing MariaDB Connection Testing")
        
        # Test with invalid connection parameters (should fail gracefully)
        invalid_db_config = {
            "db_host": "invalid-host.example.com",
            "db_port": "3306",
            "db_name": "test_db",
            "db_user": "test_user",
            "db_password": "test_password",
            "search_table": "test_table"
        }
        
        success, response = self.run_test(
            "Test DB Connection (Invalid Host)",
            "POST",
            "/test-db-connection",
            400,  # Should return 400 for connection failure
            invalid_db_config
        )
        
        if success:
            self.log("✅ Invalid connection properly rejected")
            if "Connection failed" in response.get("detail", ""):
                self.log("✅ Appropriate error message returned")
            else:
                self.log(f"⚠️ Error message: {response.get('detail', 'No detail')}")
        else:
            self.log("❌ Invalid connection test failed")
            return False
        
        # Test with invalid port (should return 400)
        invalid_port_config = {
            "db_host": "localhost",
            "db_port": "invalid_port",
            "db_name": "test_db",
            "db_user": "test_user",
            "db_password": "test_password"
        }
        
        success, response = self.run_test(
            "Test DB Connection (Invalid Port)",
            "POST",
            "/test-db-connection",
            400,
            invalid_port_config
        )
        
        if success:
            self.log("✅ Invalid port properly rejected")
            if "Invalid port number" in response.get("detail", ""):
                self.log("✅ Appropriate port validation error returned")
            else:
                self.log(f"⚠️ Error message: {response.get('detail', 'No detail')}")
        else:
            self.log("❌ Invalid port test failed")
            return False
        
        # Test with missing required fields
        incomplete_config = {
            "db_host": "",
            "db_name": "",
            "db_user": "",
            "db_password": ""
        }
        
        success, response = self.run_test(
            "Test DB Connection (Missing Fields)",
            "POST",
            "/test-db-connection",
            400,
            incomplete_config
        )
        
        if success:
            self.log("✅ Missing fields properly handled")
        else:
            self.log("❌ Missing fields test failed")
            return False
        
        self.log("✅ MariaDB connection testing validation working correctly")
        return True

    def test_analytics_functionality(self) -> bool:
        """Test analytics event recording and summary retrieval"""
        self.log("📊 Testing Analytics Functionality")
        
        if not self.widget_key:
            self.log("❌ No widget key available for analytics testing")
            return False
        
        # Test recording different types of analytics events
        test_events = [
            {
                "event_type": "widget_opened",
                "visitor_id": f"test_visitor_{uuid.uuid4().hex[:8]}",
                "data": {}
            },
            {
                "event_type": "message_sent", 
                "visitor_id": f"test_visitor_{uuid.uuid4().hex[:8]}",
                "data": {"message": "Hello, this is a test message"}
            },
            {
                "event_type": "response_received",
                "visitor_id": f"test_visitor_{uuid.uuid4().hex[:8]}",
                "data": {"response_ms": 1250}
            },
            {
                "event_type": "widget_closed",
                "visitor_id": f"test_visitor_{uuid.uuid4().hex[:8]}",
                "data": {}
            }
        ]
        
        # Record each type of event
        for i, event_data in enumerate(test_events):
            event_payload = {
                "widget_key": self.widget_key,
                **event_data
            }
            
            success, response = self.run_test(
                f"Record Analytics Event ({event_data['event_type']})",
                "POST",
                "/analytics/event",
                200,
                event_payload
            )
            
            if success and response.get("recorded"):
                self.log(f"✅ {event_data['event_type']} event recorded successfully")
            else:
                self.log(f"❌ Failed to record {event_data['event_type']} event")
                return False
        
        # Test analytics summary retrieval
        success, response = self.run_test(
            "Get Analytics Summary",
            "GET",
            "/analytics/summary",
            200
        )
        
        if success:
            self.log("✅ Analytics summary retrieved successfully")
            
            # Check expected fields in summary
            expected_fields = [
                "total_opens", "total_messages", "today_opens", "today_messages",
                "unique_visitors", "avg_response_ms", "popular_questions", "recent_events"
            ]
            
            missing_fields = []
            for field in expected_fields:
                if field not in response:
                    missing_fields.append(field)
            
            if not missing_fields:
                self.log("✅ All expected analytics fields present")
                
                # Log some key metrics
                self.log(f"   Total Opens: {response.get('total_opens', 0)}")
                self.log(f"   Total Messages: {response.get('total_messages', 0)}")
                self.log(f"   Unique Visitors: {response.get('unique_visitors', 0)}")
                self.log(f"   Avg Response Time: {response.get('avg_response_ms', 0)}ms")
                self.log(f"   Recent Events: {len(response.get('recent_events', []))}")
                
                # Check if our test events appear in recent events
                recent_events = response.get('recent_events', [])
                test_event_types = {event['event_type'] for event in test_events}
                found_event_types = {event.get('event_type') for event in recent_events}
                
                matching_events = test_event_types.intersection(found_event_types)
                if matching_events:
                    self.log(f"✅ Found test events in recent activity: {matching_events}")
                else:
                    self.log("⚠️ Test events not found in recent activity (may be expected)")
                
            else:
                self.log(f"⚠️ Missing analytics fields: {missing_fields}")
            
            return True
        else:
            self.log("❌ Failed to retrieve analytics summary")
            return False

    def test_widget_js_analytics_integration(self) -> bool:
        """Test that Widget.js includes proper analytics tracking calls"""
        self.log("📈 Testing Widget.js Analytics Integration")
        
        # Get the widget.js content
        try:
            url = f"{self.api_url}/widget.js"
            self.tests_run += 1
            self.log("🔍 Testing Widget.js Analytics Integration - GET /api/widget.js")
            
            response = requests.get(url)
            
            if response.status_code == 200:
                self.tests_passed += 1
                self.log("✅ PASSED - Status: 200")
                
                widget_js_content = response.text
                
                # Check for trackEvent function definition
                if "function trackEvent(" in widget_js_content or "trackEvent(" in widget_js_content:
                    self.log("✅ trackEvent function found in widget.js")
                else:
                    self.log("❌ trackEvent function not found in widget.js")
                    return False
                
                # Check for specific analytics event calls
                expected_events = [
                    "widget_opened",
                    "widget_closed", 
                    "message_sent",
                    "response_received"
                ]
                
                found_events = []
                for event_type in expected_events:
                    if event_type in widget_js_content:
                        found_events.append(event_type)
                        self.log(f"✅ Found {event_type} tracking in widget.js")
                    else:
                        self.log(f"⚠️ {event_type} tracking not found in widget.js")
                
                if len(found_events) >= 3:  # At least 3 out of 4 event types
                    self.log("✅ Sufficient analytics tracking events found")
                else:
                    self.log(f"⚠️ Only {len(found_events)} out of {len(expected_events)} event types found")
                
                # Check for analytics API endpoint call
                if "/api/analytics/event" in widget_js_content:
                    self.log("✅ Analytics API endpoint call found in widget.js")
                else:
                    self.log("❌ Analytics API endpoint call not found in widget.js")
                    return False
                
                # Check for response_ms tracking in response_received events
                if "response_ms" in widget_js_content:
                    self.log("✅ Response time tracking found in widget.js")
                else:
                    self.log("⚠️ Response time tracking not found in widget.js")
                
                return True
                
            else:
                self.log(f"❌ FAILED - Expected 200, got {response.status_code}")
                self.failed_tests.append({
                    "test": "Widget.js Analytics Integration",
                    "endpoint": "/api/widget.js",
                    "expected": 200,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False
                
        except Exception as e:
            self.log(f"❌ Widget.js analytics integration test exception: {str(e)}")
            return False

    def run_all_tests(self) -> bool:
        """Run complete test suite"""
        self.log("🚀 Starting AI Chatbot Installer Backend Testing")
        self.log(f"   Base URL: {self.base_url}")
        self.log(f"   API URL: {self.api_url}")
        
        test_results = []
        
        # Run test suites in order
        test_suites = [
            ("Activation Flow", self.test_activation_flow),
            ("Admin Flow", self.test_admin_flow),
            ("Setup Configuration", self.test_setup_config),
            ("Chat Functionality", self.test_chat_functionality),
            ("File Upload", self.test_file_upload),
            ("Health Check", self.test_health_check),
            ("Widget Endpoints", self.test_widget_endpoints),
            ("Export Functionality", self.test_export_functionality),
            ("Widget.js Endpoints", self.test_widget_js_endpoints),
            ("Website Crawling", self.test_website_crawling),
            ("Ollama Integration Setup", self.test_ollama_integration_setup),
            ("Chat with Website Context", self.test_chat_with_website_context),
            # NEW FEATURES TESTING
            ("WordPress Plugin Generation", self.test_wordpress_plugin_generation),
            ("MariaDB Connection Testing", self.test_mariadb_connection_testing),
            ("Analytics Functionality", self.test_analytics_functionality),
            ("Widget.js Analytics Integration", self.test_widget_js_analytics_integration),
        ]
        
        for suite_name, test_func in test_suites:
            self.log(f"\n{'='*50}")
            self.log(f"Running {suite_name} Tests")
            self.log(f"{'='*50}")
            
            try:
                result = test_func()
                test_results.append((suite_name, result))
                
                if result:
                    self.log(f"✅ {suite_name} - ALL TESTS PASSED")
                else:
                    self.log(f"❌ {suite_name} - SOME TESTS FAILED")
                    
            except Exception as e:
                self.log(f"❌ {suite_name} - EXCEPTION: {str(e)}")
                test_results.append((suite_name, False))
        
        # Print final summary
        self.print_summary(test_results)
        
        # Return True if all tests passed
        return self.tests_passed == self.tests_run

    def print_summary(self, test_results):
        """Print comprehensive test summary"""
        self.log(f"\n{'='*60}")
        self.log("📊 FINAL TEST SUMMARY")
        self.log(f"{'='*60}")
        
        self.log(f"Total Tests Run: {self.tests_run}")
        self.log(f"Tests Passed: {self.tests_passed}")
        self.log(f"Tests Failed: {self.tests_run - self.tests_passed}")
        self.log(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        self.log(f"\n📋 Test Suite Results:")
        for suite_name, result in test_results:
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"   {status} - {suite_name}")
        
        if self.failed_tests:
            self.log(f"\n❌ Failed Test Details:")
            for i, failure in enumerate(self.failed_tests, 1):
                self.log(f"   {i}. {failure.get('test', 'Unknown Test')}")
                self.log(f"      Endpoint: {failure.get('endpoint', 'N/A')}")
                if 'expected' in failure:
                    self.log(f"      Expected: {failure['expected']}, Got: {failure['actual']}")
                if 'error' in failure:
                    self.log(f"      Error: {failure['error']}")
                if 'response' in failure:
                    self.log(f"      Response: {failure['response']}")
        
        self.log(f"\n{'='*60}")

def main():
    """Main test execution"""
    tester = ChatbotInstallerTester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        tester.log("\n⚠️ Tests interrupted by user")
        return 1
    except Exception as e:
        tester.log(f"\n💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())