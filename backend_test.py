import requests
import sys
import json
from datetime import datetime

class SurveyAPITester:
    def __init__(self, base_url="https://surveystack.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_survey_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Registered user: {response['user']['email']}")
            return True, test_user
        return False, test_user

    def test_user_login(self, user_data):
        """Test user login"""
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Logged in user: {response['user']['email']}")
            return True
        return False

    def test_get_current_user(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_survey(self):
        """Test survey creation"""
        survey_data = {
            "title": "Test Customer Satisfaction Survey",
            "description": "A test survey to measure customer satisfaction",
            "questions": [
                {
                    "id": "q1",
                    "type": "multiple_choice",
                    "text": "How satisfied are you with our service?",
                    "options": ["Very Satisfied", "Satisfied", "Neutral", "Dissatisfied"],
                    "required": True
                },
                {
                    "id": "q2",
                    "type": "short_answer",
                    "text": "What can we improve?",
                    "required": False
                }
            ]
        }
        
        success, response = self.run_test(
            "Create Survey",
            "POST",
            "surveys",
            200,
            data=survey_data
        )
        
        if success and 'id' in response:
            self.created_survey_id = response['id']
            print(f"   Created survey ID: {self.created_survey_id}")
            return True
        return False

    def test_get_surveys(self):
        """Test get user surveys"""
        success, response = self.run_test(
            "Get User Surveys",
            "GET",
            "surveys",
            200
        )
        
        if success:
            print(f"   Found {len(response)} surveys")
            return True
        return False

    def test_get_survey_by_id(self):
        """Test get survey by ID"""
        if not self.created_survey_id:
            print("❌ No survey ID available for testing")
            return False
            
        success, response = self.run_test(
            "Get Survey by ID",
            "GET",
            f"surveys/{self.created_survey_id}",
            200
        )
        
        if success:
            print(f"   Survey title: {response.get('title', 'N/A')}")
            return True
        return False

    def test_update_survey(self):
        """Test survey update"""
        if not self.created_survey_id:
            print("❌ No survey ID available for testing")
            return False
            
        update_data = {
            "title": "Updated Test Survey",
            "status": "closed"
        }
        
        success, response = self.run_test(
            "Update Survey",
            "PUT",
            f"surveys/{self.created_survey_id}",
            200,
            data=update_data
        )
        
        if success:
            print(f"   Updated title: {response.get('title', 'N/A')}")
            print(f"   Updated status: {response.get('status', 'N/A')}")
            return True
        return False

    def test_submit_survey_response(self):
        """Test survey response submission"""
        if not self.created_survey_id:
            print("❌ No survey ID available for testing")
            return False
            
        # First, reactivate the survey
        self.run_test(
            "Reactivate Survey",
            "PUT",
            f"surveys/{self.created_survey_id}",
            200,
            data={"status": "active"}
        )
        
        response_data = {
            "respondent_email": "respondent@example.com",
            "answers": [
                {
                    "question_id": "q1",
                    "answer": "Very Satisfied"
                },
                {
                    "question_id": "q2",
                    "answer": "Great service, keep it up!"
                }
            ]
        }
        
        success, response = self.run_test(
            "Submit Survey Response",
            "POST",
            f"surveys/{self.created_survey_id}/responses",
            200,
            data=response_data
        )
        
        if success:
            print(f"   Response ID: {response.get('id', 'N/A')}")
            return True
        return False

    def test_get_survey_responses(self):
        """Test get survey responses"""
        if not self.created_survey_id:
            print("❌ No survey ID available for testing")
            return False
            
        success, response = self.run_test(
            "Get Survey Responses",
            "GET",
            f"surveys/{self.created_survey_id}/responses",
            200
        )
        
        if success:
            print(f"   Found {len(response)} responses")
            return True
        return False

    def test_get_survey_analytics(self):
        """Test get survey analytics"""
        if not self.created_survey_id:
            print("❌ No survey ID available for testing")
            return False
            
        success, response = self.run_test(
            "Get Survey Analytics",
            "GET",
            f"surveys/{self.created_survey_id}/analytics",
            200
        )
        
        if success:
            print(f"   Total responses: {response.get('total_responses', 0)}")
            print(f"   Completion rate: {response.get('completion_rate', 0)}%")
            return True
        return False

    def test_delete_survey(self):
        """Test survey deletion"""
        if not self.created_survey_id:
            print("❌ No survey ID available for testing")
            return False
            
        success, response = self.run_test(
            "Delete Survey",
            "DELETE",
            f"surveys/{self.created_survey_id}",
            200
        )
        
        if success:
            print(f"   Survey deleted successfully")
            return True
        return False

def main():
    print("🚀 Starting Survey API Testing...")
    print("=" * 50)
    
    tester = SurveyAPITester()
    
    # Test authentication flow
    print("\n📝 Testing Authentication...")
    reg_success, user_data = tester.test_user_registration()
    if not reg_success:
        print("❌ Registration failed, stopping tests")
        return 1
    
    login_success = tester.test_user_login(user_data)
    if not login_success:
        print("❌ Login failed, stopping tests")
        return 1
    
    if not tester.test_get_current_user():
        print("❌ Get current user failed")
    
    # Test survey management
    print("\n📊 Testing Survey Management...")
    if not tester.test_create_survey():
        print("❌ Survey creation failed, stopping survey tests")
        return 1
    
    tester.test_get_surveys()
    tester.test_get_survey_by_id()
    tester.test_update_survey()
    
    # Test survey responses
    print("\n📋 Testing Survey Responses...")
    tester.test_submit_survey_response()
    tester.test_get_survey_responses()
    tester.test_get_survey_analytics()
    
    # Cleanup
    print("\n🧹 Cleanup...")
    tester.test_delete_survey()
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"❌ {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())