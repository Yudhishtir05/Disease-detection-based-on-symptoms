import google.generativeai as genai
import textwrap

GOOGLE_API_KEY = "AIzaSyCwSvLc-2PHXhbIFLEVq2kE86WBsG9F7A0"

genai.configure(api_key=GOOGLE_API_KEY)

def diseaseDetail(term):
    """
    Uses Gemini AI to fetch detailed disease information.
    """
    try:
        # Initialize the Model
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        prompt = f"""
        Generate a comprehensive overview for the disease : '{term}' , that includes the following components:

1. **Brief Description**: Provide a concise summary of the disease, including its nature, cause, and any relevant background information.

2. **Common Symptoms**: List the most prevalent symptoms associated with the disease. Organize this section in bullet points for clarity and ease of reading.

3. **Recommended Treatment**: Outline the standard treatment options available for the disease, including any medications, therapies, or lifestyle changes that may be recommended.

4. **When to Seek Specialists**: Specify the signs or circumstances under which a patient should consider consulting a specialist, detailing any warning signs or progression of symptoms that necessitate expert evaluation.

Ensure that the information is accurate, up-to-date , and presented in a clear and engaging manner.
        """

        response = model.generate_content(prompt)
        
        # formatting the text to look good in the console
        cleaned_text = response.text.replace('**', '').replace('*', '-')
        
        return cleaned_text

    except Exception as e:
        return f"Error: Could not fetch details from Gemini AI. Reason: {str(e)}"

if __name__ == "__main__":
    test_disease = "Malaria"
    print(f"Testing Gemini API with: {test_disease}...\n")
    print(diseaseDetail(test_disease))