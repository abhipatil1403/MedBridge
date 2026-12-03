import asyncio
import httpx

async def main():
    async with httpx.AsyncClient(base_url="http://localhost:3000") as client:
        print("Testing Consultation Booking API (/api/cases/book-consult)...")
        consult_res = await client.post("/api/cases/book-consult", json={
            "consultType": "video",
            "doctorName": "Dr. Rajesh Sharma",
            "doctorSpecialty": "Cardiology",
            "teleconsultFeeUsd": 35,
            "patientName": "Amina Al-Falasi",
            "patientEmail": "amina.test@example.com",
            "patientPhone": "+971501112233",
            "patientCountry": "United Arab Emirates",
            "conditionNotes": "Evaluation for robotic bypass surgery and surgical candidacy in Delhi."
        })
        print(f"Status: {consult_res.status_code}")
        consult_data = consult_res.json()
        print("Result:", consult_data)
        assert consult_res.status_code == 200
        assert consult_data.get("success") is True
        case_id = consult_data.get("caseId")
        case_number = consult_data.get("caseNumber")
        print(f"Created Case: {case_number} (ID: {case_id})")

        print("\nTesting Vault File Upload API (/api/vault/upload)...")
        sample_file_content = b"%PDF-1.4 sample clinical record test content for testing vault upload"
        files = {
            "file": ("test-mri-report.pdf", sample_file_content, "application/pdf")
        }
        data = {
            "caseId": case_id,
            "category": "imaging_report",
            "analyzeWithAi": "true"
        }
        vault_res = await client.post("/api/vault/upload", files=files, data=data)
        print(f"Vault Status: {vault_res.status_code}")
        vault_data = vault_res.json()
        print("Vault Result:", {
            "success": vault_data.get("success"),
            "docId": vault_data.get("document", {}).get("id"),
            "storage_path": vault_data.get("document", {}).get("storage_path"),
            "signedUrl": bool(vault_data.get("signedUrl")),
            "extraction": bool(vault_data.get("extraction"))
        })
        assert vault_res.status_code == 200
        assert vault_data.get("success") is True

        print("\nTesting Vault Signed URL Generation (/api/vault/signed-url)...")
        storage_path = vault_data.get("document", {}).get("storage_path")
        sign_res = await client.post("/api/vault/signed-url", json={
            "storagePath": storage_path,
            "expiresIn": 1800
        })
        print(f"Signed URL Status: {sign_res.status_code}")
        sign_data = sign_res.json()
        print("Signed URL generated:", bool(sign_data.get("signedUrl")))
        assert sign_res.status_code == 200
        assert "token=" in sign_data.get("signedUrl", "")

        print("\nALL BACKEND HIGH-CONVERSION JOURNEYS & VAULT APIS VERIFIED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(main())
