import warnings
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt
from decimal import Decimal

# Sklearn Imports
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import accuracy_score, classification_report
from sklearn.naive_bayes import MultinomialNB
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from sklearn.neural_network import MLPClassifier

# Ignore warnings
warnings.filterwarnings("ignore")

# 1. DATA LOADING
print("Loading datasets...")
# Load Dataset
df_comb = pd.read_csv("D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_comb.csv")

# Create Features (X) and Labels (Y)
X = df_comb.iloc[:, 1:]
Y = df_comb.iloc[:, 0:1]

# Train-Test Split (90% Train, 10% Test)
x_train, x_test, y_train, y_test = train_test_split(X, Y, test_size=0.10, random_state=42)

# 2. MODEL DEFINITIONS (The Smart Dictionary)
models = {
    "MNB": MultinomialNB(),
    "RF": RandomForestClassifier(n_estimators=10, criterion='entropy', random_state=42),
    "KNN": KNeighborsClassifier(n_neighbors=7, weights='distance', n_jobs=4),
    "LR": LogisticRegression(max_iter=1000),
    "SVM": SVC(),
    "DT": DecisionTreeClassifier(criterion='entropy', random_state=42),
    "MLP": MLPClassifier(hidden_layer_sizes=(32, 32, 32), activation='relu', solver='adam', max_iter=50, random_state=42)
}

# Lists to store results for plotting
model_names = []
acc_scores = []
cv_scores = []

# 3. TRAINING LOOP
print("\nStarting Model Comparison...\n")
print(f"{'Model':<10} | {'Test Accuracy':<15} | {'Cross-Val Accuracy':<18}")
print("-" * 50)

best_model_name = ""
best_acc = 0
best_model_obj = None

for name, model in models.items():
    # 1. Train the model
    clf = model.fit(x_train, y_train.values.ravel())
    
    # 2. Test Accuracy
    y_pred = clf.predict(x_test)
    acc = accuracy_score(y_test, y_pred) * 100
    
    # 3. Cross Validation (5-Fold)
    # Note: We use X and Y (full dataset) for CV to get a robust score
    scores = cross_val_score(model, X, Y.values.ravel(), cv=5)
    cv_acc = scores.mean() * 100
    
    # Store results
    model_names.append(name)
    acc_scores.append(round(acc, 2))
    cv_scores.append(round(cv_acc, 2))
    
    # Print Row
    print(f"{name:<10} | {round(acc, 2)}%          | {round(cv_acc, 2)}%")
    
    # Track Best Model
    if acc > best_acc:
        best_acc = acc
        best_model_name = name
        best_model_obj = clf

# 4. VISUALIZATION (Grouped Bar Chart)
print(f"\nTraining Complete. Best Model: {best_model_name} with {round(best_acc, 2)}%")

# Create a DataFrame for Seaborn
results_df = pd.DataFrame({
    'Model': model_names * 2,
    'Accuracy': acc_scores + cv_scores,
    'Type': ['Test Accuracy'] * len(models) + ['Cross-Val Accuracy'] * len(models)
})

plt.figure(figsize=(12, 6))
sns.set_theme(style="whitegrid")

# Create Grouped Bar Plot
ax = sns.barplot(x='Model', y='Accuracy', hue='Type', data=results_df, palette="viridis")

plt.title('Comparison: Test Accuracy vs Cross-Validation Accuracy', fontsize=16)
plt.ylabel('Accuracy (%)', fontsize=12)
plt.ylim(0, 110) # Set limit slightly above 100 for text labels

# Add text labels on bars
for container in ax.containers:
    ax.bar_label(container, fmt='%.1f%%', padding=3)

plt.legend(bbox_to_anchor=(1.05, 1), loc=2, borderaxespad=0.)
plt.tight_layout()
plt.show()

# 5. DETAILED REPORT (Best Model Only)
print(f"\n Generating Detailed Report for Winner: {best_model_name}...")
y_pred_best = best_model_obj.predict(x_test)

# Check if we have too many classes to print a readable report
if len(set(Y['label_dis'])) > 50:
    print("Note: Too many classes (diseases) to print full Classification Report.")
    print("Printing weighted averages only:")
    report = classification_report(y_test, y_pred_best, output_dict=True)
    print(f"Precision (Weighted): {round(report['weighted avg']['precision']*100, 2)}%")
    print(f"Recall (Weighted):    {round(report['weighted avg']['recall']*100, 2)}%")
    print(f"F1-Score (Weighted):  {round(report['weighted avg']['f1-score']*100, 2)}%")
else:
    print(classification_report(y_test, y_pred_best))