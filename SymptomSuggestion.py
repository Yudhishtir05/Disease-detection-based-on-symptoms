import warnings
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from sklearn.model_selection import train_test_split, cross_val_score
from statistics import mean
from nltk.corpus import wordnet 
import requests
from bs4 import BeautifulSoup
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import RegexpTokenizer
from itertools import combinations
from time import time
from collections import Counter
import operator
from xgboost import XGBClassifier
import math
from Treatment import diseaseDetail
from sklearn.linear_model import LogisticRegression
warnings.simplefilter("ignore")

"""**synonyms function** finds the synonymous terms of a symptom entered by the user."""

def synonyms(term):
    synonyms = []
    response = requests.get('https://www.thesaurus.com/browse/{}'.format(term))
    soup = BeautifulSoup(response.content,  "html.parser")
    try:
        container=soup.find('section', {'class': 'MainContentContainer'}) 
        row=container.find('div',{'class':'css-191l5o0-ClassicContentCard'})
        row = row.find_all('li')
        for x in row:
            synonyms.append(x.get_text())
    except:
        None
    for syn in wordnet.synsets(term):
        synonyms+=syn.lemma_names()
    return set(synonyms)

# utlities for pre-processing
stop_words = stopwords.words('english')
lemmatizer = WordNetLemmatizer()
splitter = RegexpTokenizer(r'\w+')

# Load Datasets
df_comb = pd.read_csv("D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_comb.csv")
df_norm = pd.read_csv("D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_norm.csv")

X = df_comb.iloc[:, 1:]
Y = df_comb.iloc[:, 0:1]

"""Using **Logistic Regression (LR) Classifier**"""

lr = LogisticRegression()
lr = lr.fit(X, Y)
scores = cross_val_score(lr, X, Y, cv=5)

X = df_norm.iloc[:, 1:]
Y = df_norm.iloc[:, 0:1]

# List of symptoms
dataset_symptoms = list(X.columns)

"""# Symptoms initially taken from user."""

# Taking symptoms from user as input 
user_symptoms = str(input("Please enter symptoms separated by comma(,):\n")).lower().split(',')
# Preprocessing the input symptoms
processed_user_symptoms=[]
for sym in user_symptoms:
    sym=sym.strip()
    sym=sym.replace('-',' ')
    sym=sym.replace("'",'')
    sym = ' '.join([lemmatizer.lemmatize(word) for word in splitter.tokenize(sym)])
    processed_user_symptoms.append(sym)

"""Pre-processing on symptoms entered by user is done."""

# Taking each user symptom and finding all its synonyms and appending it to the pre-processed symptom string
user_symptoms = []
for user_sym in processed_user_symptoms:
    user_sym = user_sym.split()
    str_sym = set()
    for comb in range(1, len(user_sym)+1):
        for subset in combinations(user_sym, comb):
            subset=' '.join(subset)
            subset = synonyms(subset) 
            str_sym.update(subset)
    str_sym.add(' '.join(user_sym))
    user_symptoms.append(' '.join(str_sym).replace('_',' '))

print("After query expansion done by using the symptoms entered")
print(user_symptoms)

"""The below procedure is performed in order to show the symptom synonmys found for the symptoms entered by the user."""

# Loop over all the symptoms in dataset and check its similarity score to the synonym string of the user-input 
found_symptoms = set()
for idx, data_sym in enumerate(dataset_symptoms):
    data_sym_split=data_sym.split()
    for user_sym in user_symptoms:
        count=0
        for symp in data_sym_split:
            if symp in user_sym.split():
                count+=1
        if count/len(data_sym_split)>0.5:
            found_symptoms.add(data_sym)
found_symptoms = list(found_symptoms)

"""## **Prompt the user to select the relevant symptoms**"""

# Print all found symptoms
print("Top matching symptoms from your search!")
for idx, symp in enumerate(found_symptoms):
    print(idx,":",symp)
    
# Show the related symptoms found in the dataset and ask user to select among them
select_list = input("\nPlease select the relevant symptoms. Enter indices (separated-space):\n").split()

# Find other relevant symptoms from the dataset based on user symptoms
dis_list = set()
final_symp = [] 
counter_list = []
for idx in select_list:
    symp=found_symptoms[int(idx)]
    final_symp.append(symp)
    dis_list.update(set(df_norm[df_norm[symp]==1]['label_dis']))
   
for dis in dis_list:
    row = df_norm.loc[df_norm['label_dis'] == dis].values.tolist()
    row[0].pop(0)
    for idx,val in enumerate(row[0]):
        if val!=0 and dataset_symptoms[idx] not in final_symp:
            counter_list.append(dataset_symptoms[idx])

"""## To find symptoms which generally co-occur"""

# Symptoms that co-occur with the ones selected by user              
dict_symp = dict(Counter(counter_list))
dict_symp_tup = sorted(dict_symp.items(), key=operator.itemgetter(1),reverse=True)   

"""## User is presented with a list of co-occuring symptoms"""

# Iteratively, suggest top co-occuring symptoms to the user
found_symptoms=[]
count=0
for tup in dict_symp_tup:
    count+=1
    found_symptoms.append(tup[0])
    if count%5==0 or count==len(dict_symp_tup):
        print("\nCommon co-occuring symptoms:")
        for idx,ele in enumerate(found_symptoms):
            print(idx,":",ele)
        select_list = input("Do you have have of these symptoms? If Yes, enter the indices (space-separated), 'no' to stop, '-1' to skip:\n").lower().split();
        if select_list[0]=='no':
            break
        if select_list[0]=='-1':
            found_symptoms = [] 
            continue
        for idx in select_list:
            final_symp.append(found_symptoms[int(idx)])
        found_symptoms = []

"""Final Symptom list"""

# Create query vector based on symptoms selected by the user
print("\nFinal list of Symptoms that will be used for prediction:")
sample_x = [0 for x in range(0,len(dataset_symptoms))]
for val in final_symp:
    print(val)
    sample_x[dataset_symptoms.index(val)]=1

"""Prediction of disease is done"""

# Predict disease
# We train the model on the full dataset
lr = LogisticRegression()
lr = lr.fit(X, Y)

# Get raw probabilities for ALL 261 diseases from the trained model
# prediction[0] is an array of 261 probability scores based on the trained weights
prediction = lr.predict_proba([sample_x])

"""Show top diseases and their probabilities to the user."""

k = 10
diseases = list(set(Y['label_dis']))
diseases.sort()

# Get indices of the top 10 highest raw scores from the model
topk = prediction[0].argsort()[-k:][::-1]

"""# **Showing the list of top diseases with Normalized Probability**"""

print(f"\nTop {k} diseases predicted based on symptoms")

# 1. Fetch the raw probabilities for the top diseases directly from the model
topk_dict = {}
raw_scores = []
for idx, t in enumerate(topk):
    raw_score = prediction[0][t]
    raw_scores.append(raw_score)
    topk_dict[t] = raw_score

# 2. Normalize these scores to get relative probabilities
total_score = sum(raw_scores)

# 3. Print the Final Output
j = 0
topk_index_mapping = {}

# Sort by the score (highest first)
topk_sorted = dict(sorted(topk_dict.items(), key=lambda kv: kv[1], reverse=True))

for key in topk_sorted:
    raw_val = topk_sorted[key]
    
    # Calculate relative percentage: (Individual Score / Sum of Top 10 Scores) * 100
    if total_score > 0:
        normalized_prob = (raw_val / total_score) * 100
    else:
        normalized_prob = 0
        
    print(str(j) + " Disease name:", diseases[key], "\tProbability:", str(round(normalized_prob, 2)) + "%")
    topk_index_mapping[j] = key
    j += 1

select = input("\nMore details about the disease? Enter index of disease or '-1' to discontinue and close the system:\n")
if select != '-1':
    dis = diseases[topk_index_mapping[int(select)]]
    print()
    print(diseaseDetail(dis))