import os
os.environ["TF_USE_LEGACY_KERAS"] = "1"

# 1. imports
import sys
import types
import warnings
import numpy as np
import pandas as pd
import operator
import requests
import re
from itertools import combinations
from collections import Counter

# NLTK Imports
import nltk
from nltk.stem import WordNetLemmatizer
from nltk.corpus import stopwords
from nltk.tokenize import RegexpTokenizer
from nltk.corpus import wordnet

# TensorFlow & Keras Imports
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import initializers, regularizers
from tensorflow.keras.layers import Dense, Dropout, BatchNormalization
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from sklearn.preprocessing import LabelEncoder
from tensorflow.keras.utils import to_categorical

#Connect to Treatment module
try:
    from Treatment import diseaseDetail
except ImportError:
    print("[Warning] Treatment.py not found. 'More Info' feature might fail.")
    def diseaseDetail(x): return "Error: Treatment.py missing."

# Suppress Warnings
warnings.simplefilter("ignore")
nltk.download('stopwords', quiet=True)
nltk.download('wordnet', quiet=True)

# PATCH FOR NSL COMPATIBILITY 
dummy_estimator = types.ModuleType("tensorflow.estimator")
sys.modules["tensorflow.estimator"] = dummy_estimator
tf.estimator = dummy_estimator
sys.modules['tensorflow'].estimator = dummy_estimator

# 2. DATA LOADING & PREPROCESSING

print("Loading Data and Initializing High-Precision Training...")

# Load Dataset
try:
    df_comb = pd.read_csv(r"D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_comb.csv")
    df_norm = pd.read_csv(r"D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_norm.csv")
except FileNotFoundError:
    print("Error: Dataset files not found. Please check the paths.")
    sys.exit()

# Prepare Data
X_data = df_comb.iloc[:, 1:]
Y_data = df_comb.iloc[:, 0:1]

# List of all symptoms (columns)
dataset_symptoms = list(X_data.columns)
total_symptoms_len = len(dataset_symptoms)

# Label Encoding
lb = LabelEncoder()
Y_indices = lb.fit_transform(Y_data['label_dis'])
Y_cat = to_categorical(Y_indices)
X_array = np.array(X_data)
total_disease_len = len(set(Y_data['label_dis']))

# 3. HIGH-PRECISION MODEL DEFINITION

def build_precision_model():
    """
    A Deeper, Regularized Architecture for Maximum Accuracy.
    """
    inputs = keras.Input(shape=(total_symptoms_len,), dtype=tf.float32, name='symptom_input')
    
    # Layer 1: Wide & Robust
    x = Dense(1024, kernel_initializer='he_normal')(inputs)
    x = BatchNormalization()(x)
    x = keras.layers.Activation('relu')(x)
    x = Dropout(0.3)(x)

    # Layer 2: Deep Feature Extraction
    x = Dense(512, kernel_initializer='he_normal')(x)
    x = BatchNormalization()(x)
    x = keras.layers.Activation('relu')(x)
    x = Dropout(0.3)(x)

    # Layer 3: Finer Details
    x = Dense(256, kernel_initializer='he_normal')(x)
    x = BatchNormalization()(x)
    x = keras.layers.Activation('relu')(x)
    x = Dropout(0.2)(x)

    # Output Layer
    outputs = Dense(total_disease_len, activation='softmax')(x)
    
    model = keras.Model(inputs=inputs, outputs=outputs, name='High_Precision_Net')
    return model

# Initialize
model = build_precision_model()

# Optimizer
opt = keras.optimizers.Adam(learning_rate=0.001)

model.compile(optimizer=opt, 
              loss='categorical_crossentropy', 
              metrics=['accuracy'])

# 4. SMART TRAINING 

print("Training Model (This may take a moment)...")

# Early Stopping Callback
early_stop = EarlyStopping(
    monitor='loss', 
    patience=5, 
    verbose=1, 
    restore_best_weights=True
)

# Train the model
history = model.fit(
    X_array, 
    Y_cat, 
    epochs=50,
    batch_size=32,
    verbose=1, 
    callbacks=[early_stop]
)

final_acc = history.history['accuracy'][-1] * 100
print(f"Training Complete. Final Model Accuracy: {round(final_acc, 2)}%")

# 5. HELPER FUNCTIONS 

def synonyms(term):
    synonyms = []
    try:
        response = requests.get(f'https://www.thesaurus.com/browse/{term}')
        soup = BeautifulSoup(response.content, "html.parser")
        container = soup.find('section', {'class': 'MainContentContainer'}) 
        row = container.find('div',{'class':'css-191l5o0-ClassicContentCard'})
        for x in row.find_all('li'):
            synonyms.append(x.get_text())
    except:
        pass
    for syn in wordnet.synsets(term):
        synonyms += syn.lemma_names()
    return set(synonyms)

lemmatizer = WordNetLemmatizer()
splitter = RegexpTokenizer(r'\w+')

# 6. USER INTERACTION LOOP

# Input
user_input = str(input("\nPlease enter symptoms separated by comma(,):\n")).lower().split(',')

# Preprocessing
processed_user_symptoms = []
for sym in user_input:
    sym = sym.strip().replace('-', ' ').replace("'", '')
    sym = ' '.join([lemmatizer.lemmatize(word) for word in splitter.tokenize(sym)])
    processed_user_symptoms.append(sym)

# Query Expansion (Synonyms)
expanded_symptoms = []
for user_sym in processed_user_symptoms:
    user_sym_split = user_sym.split()
    str_sym = set()
    for comb in range(1, len(user_sym_split) + 1):
        for subset in combinations(user_sym_split, comb):
            subset_str = ' '.join(subset)
            str_sym.update(synonyms(subset_str))
            str_sym.add(subset_str)
    str_sym.add(' '.join(user_sym_split))
    expanded_symptoms.append(' '.join(str_sym).replace('_', ' '))

print("\nQuery expansion (Synonyms found):")
print(expanded_symptoms)

# Match with Dataset
found_symptoms = set()
for data_sym in dataset_symptoms:
    data_sym_split = data_sym.split()
    for user_sym in expanded_symptoms:
        count = 0
        for part in data_sym_split:
            if part in user_sym.split():
                count += 1
        if count / len(data_sym_split) > 0.5:
            found_symptoms.add(data_sym)

found_symptoms = list(found_symptoms)

# Selection Prompt
print("\nTop matching symptoms from your search!")
for idx, symp in enumerate(found_symptoms):
    print(f"{idx}: {symp}")

select_list = input("\nPlease select the relevant symptoms. Enter indices (space-separated):\n").split()
final_symp = [found_symptoms[int(idx)] for idx in select_list]

# Co-occurrence Logic
dis_list = set()
counter_list = []
for symp in final_symp:
    dis_list.update(set(df_norm[df_norm[symp] == 1]['label_dis']))

for dis in dis_list:
    row = df_norm.loc[df_norm['label_dis'] == dis].values.tolist()
    row[0].pop(0) # remove label
    for idx, val in enumerate(row[0]):
        if val != 0 and dataset_symptoms[idx] not in final_symp:
            counter_list.append(dataset_symptoms[idx])

dict_symp = dict(Counter(counter_list))
dict_symp_tup = sorted(dict_symp.items(), key=operator.itemgetter(1), reverse=True)

# Suggest Co-occurring
temp_found = []
count = 0
for tup in dict_symp_tup:
    count += 1
    temp_found.append(tup[0])
    if count % 5 == 0 or count == len(dict_symp_tup):
        print("\nCommon co-occurring symptoms:")
        for idx, ele in enumerate(temp_found):
            print(f"{idx}: {ele}")
        
        sel = input("Do you have any of these? (indices space-separated, 'no' to stop, '-1' to skip):\n").lower().split()
        if sel[0] == 'no': break
        if sel[0] == '-1': 
            temp_found = []
            continue
        for idx in sel:
            final_symp.append(temp_found[int(idx)])
        temp_found = []

# 7. HIGH-PRECISION PREDICTION
print("\nFinal list of Symptoms used for prediction:", final_symp)

# Create Input Vector
input_vector = np.zeros((1, total_symptoms_len))
for sym in final_symp:
    if sym in dataset_symptoms:
        idx = dataset_symptoms.index(sym)
        input_vector[0][idx] = 1

# GET PREDICTIONS
predictions = model.predict(input_vector)

# Normalize Top Probabilities
k = 10
top_k_indices = predictions[0].argsort()[-k:][::-1]
top_k_diseases = lb.inverse_transform(top_k_indices)

print(f"\n==========================================")
print(f"   AI MODEL PREDICTION (High Precision)   ")
print(f"==========================================")

topk_dict = {}
raw_scores_sum = 0
for i, idx in enumerate(top_k_indices):
    score = predictions[0][idx]
    raw_scores_sum += score
    topk_dict[top_k_diseases[i]] = score

j = 0
topk_mapping = {}

for disease, raw_score in topk_dict.items():
    if raw_scores_sum > 0:
        norm_prob = (raw_score / raw_scores_sum) * 100
    else:
        norm_prob = 0
    
    print(f"{j}. Disease: {disease} \t Probability: {round(norm_prob, 2)}%")
    topk_mapping[j] = disease
    j += 1

# 8. TREATMENT DETAIL (Gemini Powered)

select = input("\nMore details about the disease? Enter index or '-1' to exit:\n")
if select != '-1':
    dis_name = topk_mapping[int(select)]
    print(f"\nContacting Gemini AI for details on {dis_name}...\n")
    print(diseaseDetail(dis_name))