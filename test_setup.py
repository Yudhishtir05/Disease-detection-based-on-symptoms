print("Testing library imports...")

try:
    import pandas as pd
    print("✓ pandas installed")
except:
    print("✗ pandas NOT installed")

try:
    import numpy as np
    print("✓ numpy installed")
except:
    print("✗ numpy NOT installed")

try:
    from sklearn.linear_model import LogisticRegression
    print("✓ scikit-learn installed")
except:
    print("✗ scikit-learn NOT installed")

try:
    import nltk
    nltk.download('all')
    print("✓ nltk installed")
except:
    print("✗ nltk NOT installed")

try:
    import requests
    print("✓ requests installed")
except:
    print("✗ requests NOT installed")

try:
    from bs4 import BeautifulSoup
    print("✓ beautifulsoup4 installed")
except:
    print("✗ beautifulsoup4 NOT installed")

try:
    import xgboost
    print("✓ xgboost installed")
except:
    print("✗ xgboost NOT installed")

try:
    import matplotlib.pyplot as plt
    print("✓ matplotlib installed")
except:
    print("✗ matplotlib NOT installed")

try:
    import google.generativeai as genai
    print("✓ google-generativeai installed")
except:
    print("✗ google-generativeai NOT installed")

print("\nAll tests completed!")
