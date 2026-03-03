import pandas as pd
import os

print("Checking CSV files...")

comb_path = ("D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_comb.csv")
norm_path = ("D:\Projects\Disease-Detection-based-on-Symptoms\data_files\processed_data\dis_sym_dataset_norm.csv")

if os.path.exists(comb_path):
    print(f"✓ Found {comb_path}")
    df = pd.read_csv(comb_path)
    print(f"  Shape: {df.shape}")
    print(f"  Columns: {df.columns[:5].tolist()}...")
else:
    print(f"✗ NOT found: {comb_path}")

if os.path.exists(norm_path):
    print(f"✓ Found {norm_path}")
    df = pd.read_csv(norm_path)
    print(f"  Shape: {df.shape}")
    print(f"  Columns: {df.columns[:5].tolist()}...")
else:
    print(f"✗ NOT found: {norm_path}")
