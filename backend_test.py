#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Chatbot Widget System
Tests all endpoints with proper authentication and error handling
"""

import requests
import sys
import json
import uuid
from datetime import datetime
from typing import Dict, Any, Optional

class ChatbotAPITester:
    def __init__(self, base_url: str = "https://chatbot-install-hub.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        
        # Test tracking
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
        # Auth state
        self.access_token = None
        self.user_id = None
        self.bot_id = None
        
        # Test data
        self.test_email = f"test_{datetime.now().strftime('%H%M%S')}@test.com"
        self.test_password = "TestPass123!"
        self.admin_email = "admin@chatbot.com"
        self.admin_password = "Admin@123"
        self.product_key = "CHATBOT-PRO-2026"

    def log(self, message: str, level: str = "INFO"):
        """Log test messages with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, headers: Optional[Dict] = None) -> tuple[bool, Dict]:
        """Run a single API test with comprehensive error handling"""
        url = f"{self.api_url}/{endpoint.lstrip('/')}"
        test_headers = self.session.headers.copy()
        
        if headers:
            test_headers.update(headers)
            
        if self.access_token:
            test_headers['Authorization'] = f'Bearer {self.access_token}'

        self.tests_run += 1
        self.log(f"🔍 Testing {name} - {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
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

    def test_auth_flow(self) -> bool:
        """Test complete authentication flow"""
        self.log("🔐 Testing Authentication Flow")
        
        # Test user registration
        success, response = self.run_test(
            "User Registration",
            "POST",
            "/auth/register",
            200,
            {
                "email": self.test_email,
                "password": self.test_password,
                "name": "Test User"
            }
        )
        
        if success and "token" in response:
            self.access_token = response["token"]
            self.user_id = response["id"]
            self.log(f"✅ Registration successful, got token")
        else:
            self.log("❌ Registration failed")
            return False

        # Test login with admin credentials
        success, response = self.run_test(
            "Admin Login",
            "POST", 
            "/auth/login",
            200,
            {
                "email": self.admin_email,
                "password": self.admin_password
            }
        )
        
        if success and "token" in response:
            self.access_token = response["token"]
            self.user_id = response["id"]
            self.log(f"✅ Admin login successful")
        else:
            self.log("❌ Admin login failed")
            return False

        # Test /auth/me endpoint
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "/auth/me", 
            200
        )
        
        if success:
            self.log(f"✅ User info retrieved: {response.get('email', 'N/A')}")
        else:
            self.log("❌ Failed to get user info")
            return False

        return True

    def test_activation(self) -> bool:
        """Test product activation"""
        self.log("🔑 Testing Product Activation")
        
        success, response = self.run_test(
            "Product Activation",
            "POST",
            "/activate",
            200,
            {"product_key": self.product_key}
        )
        
        if success and response.get("activated"):
            self.log("✅ Product activation successful")
            return True
        else:
            self.log("❌ Product activation failed")
            return False

    def test_bot_management(self) -> bool:
        """Test bot CRUD operations"""
        self.log("🤖 Testing Bot Management")
        
        # Create bot
        bot_config = {
            "bot_name": "Test Bot",
            "icon_text": "TB",
            "welcome_message": "Hello! I'm a test bot.",
            "ai_provider": "openai",
            "ai_model": "gpt-4o-mini",
            "accent_color": "#0052FF",
            "theme": "light",
            "widget_position": "bottom-right"
        }
        
        success, response = self.run_test(
            "Create Bot",
            "POST",
            "/bots",
            200,
            bot_config
        )
        
        if success and "id" in response:
            self.bot_id = response["id"]
            self.log(f"✅ Bot created with ID: {self.bot_id}")
        else:
            self.log("❌ Bot creation failed")
            return False

        # Get bots list
        success, response = self.run_test(
            "Get Bots List",
            "GET",
            "/bots",
            200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log(f"✅ Retrieved {len(response)} bots")
        else:
            self.log("❌ Failed to get bots list")
            return False

        # Get specific bot
        success, response = self.run_test(
            "Get Bot by ID",
            "GET",
            f"/bots/{self.bot_id}",
            200
        )
        
        if success and response.get("id") == self.bot_id:
            self.log("✅ Bot retrieved successfully")
        else:
            self.log("❌ Failed to get bot by ID")
            return False

        # Update bot
        update_data = {**bot_config, "bot_name": "Updated Test Bot"}
        success, response = self.run_test(
            "Update Bot",
            "PUT",
            f"/bots/{self.bot_id}",
            200,
            update_data
        )
        
        if success and response.get("bot_name") == "Updated Test Bot":
            self.log("✅ Bot updated successfully")
        else:
            self.log("❌ Bot update failed")
            return False

        return True

    def test_chat_functionality(self) -> bool:
        """Test chat and AI response functionality"""
        if not self.bot_id:
            self.log("❌ No bot ID available for chat testing")
            return False
            
        self.log("💬 Testing Chat Functionality")
        
        # Send chat message
        success, response = self.run_test(
            "Send Chat Message",
            "POST",
            f"/chat/{self.bot_id}",
            200,
            {
                "message": "Hello, can you help me?",
                "conversation_id": None
            }
        )
        
        if success and "ai_message" in response:
            conversation_id = response.get("conversation_id")
            self.log(f"✅ Chat message sent, got AI response")
            self.log(f"   AI Response: {response['ai_message']['content'][:100]}...")
            
            # Test conversation retrieval
            success, conv_response = self.run_test(
                "Get Conversations",
                "GET",
                f"/conversations/{self.bot_id}",
                200
            )
            
            if success and isinstance(conv_response, list):
                self.log(f"✅ Retrieved {len(conv_response)} conversations")
            else:
                self.log("❌ Failed to get conversations")
                return False
                
            # Test message retrieval
            if conversation_id:
                success, msg_response = self.run_test(
                    "Get Messages",
                    "GET",
                    f"/messages/{conversation_id}",
                    200
                )
                
                if success and isinstance(msg_response, list):
                    self.log(f"✅ Retrieved {len(msg_response)} messages")
                else:
                    self.log("❌ Failed to get messages")
                    return False
            
            return True
        else:
            self.log("❌ Chat message failed")
            return False

    def test_health_check(self) -> bool:
        """Test health check endpoint"""
        if not self.bot_id:
            self.log("❌ No bot ID available for health check")
            return False
            
        self.log("🏥 Testing Health Check")
        
        success, response = self.run_test(
            "Health Check",
            "GET",
            f"/health/{self.bot_id}",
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

    def test_file_upload(self) -> bool:
        """Test file upload functionality"""
        if not self.bot_id:
            self.log("❌ No bot ID available for file upload")
            return False
            
        self.log("📁 Testing File Upload")
        
        # Create a test text file
        test_content = "This is a test document for the chatbot system."
        
        try:
            # Use requests directly for file upload (different from JSON requests)
            url = f"{self.api_url}/upload/{self.bot_id}"
            headers = {'Authorization': f'Bearer {self.access_token}'}
            
            files = {'file': ('test.txt', test_content, 'text/plain')}
            response = requests.post(url, files=files, headers=headers)
            
            self.tests_run += 1
            
            if response.status_code == 200:
                self.tests_passed += 1
                self.log("✅ File upload successful")
                
                # Test file listing
                success, file_response = self.run_test(
                    "Get Uploaded Files",
                    "GET",
                    f"/files/{self.bot_id}",
                    200
                )
                
                if success and isinstance(file_response, list):
                    self.log(f"✅ Retrieved {len(file_response)} uploaded files")
                    return True
                else:
                    self.log("❌ Failed to get uploaded files")
                    return False
            else:
                self.log(f"❌ File upload failed - Status: {response.status_code}")
                self.log(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "test": "File Upload",
                    "endpoint": f"/upload/{self.bot_id}",
                    "expected": 200,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False
                
        except Exception as e:
            self.log(f"❌ File upload exception: {str(e)}")
            self.failed_tests.append({
                "test": "File Upload",
                "endpoint": f"/upload/{self.bot_id}",
                "error": str(e)
            })
            return False

    def test_widget_endpoints(self) -> bool:
        """Test public widget endpoints"""
        if not self.bot_id:
            self.log("❌ No bot ID available for widget testing")
            return False
            
        self.log("🔧 Testing Widget Endpoints")
        
        # First get the bot to find widget_key
        success, bot_response = self.run_test(
            "Get Bot for Widget Key",
            "GET",
            f"/bots/{self.bot_id}",
            200
        )
        
        if not success or "widget_key" not in bot_response:
            self.log("❌ Could not get widget key")
            return False
            
        widget_key = bot_response["widget_key"]
        
        # Test widget config endpoint (public, no auth needed)
        success, response = self.run_test(
            "Get Widget Config",
            "GET",
            f"/widget/config/{widget_key}",
            200,
            headers={}  # No auth for public endpoint
        )
        
        if success:
            self.log("✅ Widget config retrieved successfully")
        else:
            self.log("❌ Widget config retrieval failed")
            return False
            
        # Test embed code endpoint
        success, response = self.run_test(
            "Get Embed Code",
            "GET",
            f"/embed/{self.bot_id}",
            200
        )
        
        if success and "loader_snippet" in response:
            self.log("✅ Embed code generated successfully")
            return True
        else:
            self.log("❌ Embed code generation failed")
            return False

    def run_all_tests(self) -> bool:
        """Run complete test suite"""
        self.log("🚀 Starting Comprehensive Backend API Testing")
        self.log(f"   Base URL: {self.base_url}")
        self.log(f"   API URL: {self.api_url}")
        
        test_results = []
        
        # Run test suites
        test_suites = [
            ("Authentication Flow", self.test_auth_flow),
            ("Product Activation", self.test_activation),
            ("Bot Management", self.test_bot_management),
            ("Chat Functionality", self.test_chat_functionality),
            ("Health Check", self.test_health_check),
            ("File Upload", self.test_file_upload),
            ("Widget Endpoints", self.test_widget_endpoints),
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
    tester = ChatbotAPITester()
    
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